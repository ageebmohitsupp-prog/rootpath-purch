/**
 * Payments: online card payments (Moyasar) and bank transfers with receipt
 * upload + staff approval. Every completed payment:
 *   1. settles the invoices it was allocated to (oldest amount first),
 *   2. posts ONE credit line to the company ledger for the full amount,
 *   3. writes an audit record — all inside a single database transaction.
 */
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { appConfig } from '../config';
import { database, type DatabaseExecutor } from '../db/client';
import { companies, invoices, ledgerEntries, orders, paymentAllocations, payments, users } from '../db/schema';
import { recordAuditEvent, type AuditContext } from '../security/auditLog';
import type { CompanyUser } from '../auth/guards';
import type { AuthenticatedUser } from '../auth/session';
import { createHostedInvoice, fetchHostedInvoice } from '../payments/moyasarGateway';
import { storeReceiptFile } from '../storage/receiptStorage';
import { generateDocumentNumber } from './documentNumbering';
import { findOpenInvoicesForCompany, issueInvoiceForOrder } from './invoiceService';

export type PaymentTarget = { kind: 'invoices'; invoiceIds: string[] } | { kind: 'order'; orderId: string };

interface ResolvedPaymentTarget {
	purpose: 'invoice_settlement' | 'order_prepayment';
	amountHalalas: number;
	orderId: string | null;
	allocations: { invoiceId: string; amountHalalas: number }[];
	description: string;
}

type ResolveTargetResult = { ok: true; target: ResolvedPaymentTarget } | { ok: false; reason: 'nothing_to_pay' };

async function resolvePaymentTarget(
	executor: DatabaseExecutor,
	companyId: string,
	target: PaymentTarget
): Promise<ResolveTargetResult> {
	if (target.kind === 'order') {
		const [order] = await executor
			.select()
			.from(orders)
			.where(and(eq(orders.id, target.orderId), eq(orders.companyId, companyId), eq(orders.status, 'awaiting_payment')));
		if (!order) return { ok: false, reason: 'nothing_to_pay' };
		return {
			ok: true,
			target: {
				purpose: 'order_prepayment',
				amountHalalas: order.totalHalalas,
				orderId: order.id,
				allocations: [],
				description: `Rootpath order ${order.orderNumber}`
			}
		};
	}

	const uniqueInvoiceIds = [...new Set(target.invoiceIds)].slice(0, 50);
	const openInvoices = await findOpenInvoicesForCompany(executor, companyId, uniqueInvoiceIds);
	const allocations = openInvoices
		.map((invoice) => ({ invoiceId: invoice.id, amountHalalas: invoice.totalHalalas - invoice.amountPaidHalalas }))
		.filter((allocation) => allocation.amountHalalas > 0);
	if (allocations.length === 0) return { ok: false, reason: 'nothing_to_pay' };

	const invoiceNumbers = openInvoices.map((invoice) => invoice.invoiceNumber).join(', ');
	return {
		ok: true,
		target: {
			purpose: 'invoice_settlement',
			amountHalalas: allocations.reduce((sum, allocation) => sum + allocation.amountHalalas, 0),
			orderId: null,
			allocations,
			description: `Rootpath invoices ${invoiceNumbers}`
		}
	};
}

/** What the customer is about to pay, shown on the payment page before they confirm. */
export async function previewPaymentTarget(companyId: string, target: PaymentTarget) {
	const resolved = await resolvePaymentTarget(database, companyId, target);
	if (!resolved.ok) return null;
	const invoiceIds = resolved.target.allocations.map((allocation) => allocation.invoiceId);
	const invoiceRows = invoiceIds.length
		? await database
				.select({ id: invoices.id, invoiceNumber: invoices.invoiceNumber, dueDate: invoices.dueDate })
				.from(invoices)
				.where(inArray(invoices.id, invoiceIds))
		: [];
	const [order] = resolved.target.orderId
		? await database.select({ orderNumber: orders.orderNumber }).from(orders).where(eq(orders.id, resolved.target.orderId))
		: [];
	return {
		amountHalalas: resolved.target.amountHalalas,
		purpose: resolved.target.purpose,
		orderNumber: order?.orderNumber ?? null,
		invoices: invoiceRows.map((invoice) => ({
			...invoice,
			amountHalalas: resolved.target.allocations.find((allocation) => allocation.invoiceId === invoice.id)!.amountHalalas
		}))
	};
}

async function insertPaymentRecord(
	executor: DatabaseExecutor,
	values: Omit<typeof payments.$inferInsert, 'paymentNumber' | 'purpose' | 'amountHalalas' | 'orderId'>,
	target: ResolvedPaymentTarget
) {
	const paymentNumber = await generateDocumentNumber(executor, 'payment');
	const [createdPayment] = await executor
		.insert(payments)
		.values({ ...values, paymentNumber, purpose: target.purpose, amountHalalas: target.amountHalalas, orderId: target.orderId })
		.returning();
	if (target.allocations.length > 0) {
		await executor.insert(paymentAllocations).values(target.allocations.map((allocation) => ({ paymentId: createdPayment.id, ...allocation })));
	}
	return createdPayment;
}

// ─── Online payment (Moyasar) ───────────────────────────────────────────────

export type StartOnlinePaymentResult = { ok: true; redirectUrl: string } | { ok: false; reason: 'nothing_to_pay' | 'gateway_error' };

export async function startOnlinePayment(
	currentUser: CompanyUser,
	target: PaymentTarget,
	auditContext: AuditContext
): Promise<StartOnlinePaymentResult> {
	const resolved = await resolvePaymentTarget(database, currentUser.companyId, target);
	if (!resolved.ok) return resolved;

	const payment = await database.transaction(async (transaction) => {
		const createdPayment = await insertPaymentRecord(
			transaction,
			{ companyId: currentUser.companyId, method: 'card_online', status: 'initiated', submittedByUserId: currentUser.id },
			resolved.target
		);
		await recordAuditEvent(
			auditContext,
			{
				action: 'payment.online_started',
				entityType: 'payment',
				entityId: createdPayment.id,
				companyId: currentUser.companyId,
				details: { paymentNumber: createdPayment.paymentNumber, amountHalalas: createdPayment.amountHalalas }
			},
			transaction
		);
		return createdPayment;
	});

	try {
		const returnBaseUrl = `${appConfig.ORIGIN}/portal/payments/${payment.id}/return`;
		const hostedInvoice = await createHostedInvoice({
			amountHalalas: payment.amountHalalas,
			description: resolved.target.description,
			paymentId: payment.id,
			successUrl: returnBaseUrl,
			backUrl: `${appConfig.ORIGIN}/portal/invoices`,
			callbackUrl: `${appConfig.ORIGIN}/api/payments/moyasar/webhook`
		});
		await database.update(payments).set({ gatewayInvoiceId: hostedInvoice.id }).where(eq(payments.id, payment.id));
		return { ok: true, redirectUrl: hostedInvoice.url };
	} catch (gatewayError) {
		console.error('[payments] could not create Moyasar invoice', { paymentId: payment.id, error: String(gatewayError) });
		await database.update(payments).set({ status: 'failed' }).where(eq(payments.id, payment.id));
		return { ok: false, reason: 'gateway_error' };
	}
}

/**
 * Re-reads the payment status from Moyasar and records it. Safe to call many
 * times (browser return + webhook + retries): completion is idempotent.
 */
export async function synchroniseOnlinePayment(paymentId: string, auditContext: AuditContext): Promise<'completed' | 'pending' | 'failed'> {
	const [payment] = await database.select().from(payments).where(eq(payments.id, paymentId));
	if (!payment || payment.method !== 'card_online' || !payment.gatewayInvoiceId) return 'failed';
	if (payment.status === 'completed') return 'completed';
	if (payment.status === 'failed') return 'failed';

	const hostedInvoice = await fetchHostedInvoice(payment.gatewayInvoiceId);
	const isPaidInFull = hostedInvoice.status === 'paid' && hostedInvoice.amount === payment.amountHalalas && hostedInvoice.currency === 'SAR';

	if (isPaidInFull) {
		const paidGatewayPaymentId = hostedInvoice.payments?.find((gatewayPayment) => gatewayPayment.status === 'paid')?.id ?? null;
		await database.transaction(async (transaction) => {
			await transaction.update(payments).set({ gatewayPaymentId: paidGatewayPaymentId }).where(eq(payments.id, paymentId));
			await completePayment(transaction, paymentId, auditContext, 'payment.online_completed');
		});
		return 'completed';
	}

	if (['failed', 'canceled', 'expired'].includes(hostedInvoice.status)) {
		await database.update(payments).set({ status: 'failed' }).where(and(eq(payments.id, paymentId), eq(payments.status, 'initiated')));
		await recordAuditEvent(auditContext, {
			action: 'payment.online_failed',
			entityType: 'payment',
			entityId: paymentId,
			companyId: payment.companyId,
			details: { gatewayStatus: hostedInvoice.status }
		});
		return 'failed';
	}
	return 'pending';
}

export async function findPaymentIdByGatewayInvoiceId(gatewayInvoiceId: string): Promise<string | null> {
	const [payment] = await database.select({ id: payments.id }).from(payments).where(eq(payments.gatewayInvoiceId, gatewayInvoiceId));
	return payment?.id ?? null;
}

// ─── Bank transfer ──────────────────────────────────────────────────────────

export type SubmitBankTransferResult =
	| { ok: true; paymentNumber: string }
	| { ok: false; reason: 'nothing_to_pay' | 'missing' | 'too_large' | 'unsupported_type' };

export async function submitBankTransfer(
	currentUser: CompanyUser,
	target: PaymentTarget,
	bankTransferReference: string,
	receiptFile: File | null,
	auditContext: AuditContext
): Promise<SubmitBankTransferResult> {
	const resolved = await resolvePaymentTarget(database, currentUser.companyId, target);
	if (!resolved.ok) return resolved;

	const storedReceipt = await storeReceiptFile(receiptFile);
	if (!storedReceipt.ok) return storedReceipt;

	return database.transaction(async (transaction) => {
		const createdPayment = await insertPaymentRecord(
			transaction,
			{
				companyId: currentUser.companyId,
				method: 'bank_transfer',
				status: 'pending_review',
				submittedByUserId: currentUser.id,
				bankTransferReference,
				receiptStorageKey: storedReceipt.storageKey,
				receiptMimeType: storedReceipt.mimeType,
				receiptOriginalFileName: storedReceipt.originalFileName
			},
			resolved.target
		);
		await recordAuditEvent(
			auditContext,
			{
				action: 'payment.bank_transfer_submitted',
				entityType: 'payment',
				entityId: createdPayment.id,
				companyId: currentUser.companyId,
				details: { paymentNumber: createdPayment.paymentNumber, amountHalalas: createdPayment.amountHalalas, bankTransferReference }
			},
			transaction
		);
		return { ok: true, paymentNumber: createdPayment.paymentNumber };
	});
}

export type ReviewBankTransferResult = { ok: true } | { ok: false; reason: 'not_found' | 'already_reviewed' };

export async function reviewBankTransfer(
	staffUser: AuthenticatedUser,
	paymentId: string,
	decision: { approve: true } | { approve: false; rejectionReason: string },
	auditContext: AuditContext
): Promise<ReviewBankTransferResult> {
	return database.transaction(async (transaction) => {
		const [payment] = await transaction.select().from(payments).where(eq(payments.id, paymentId)).for('update');
		if (!payment || payment.method !== 'bank_transfer') return { ok: false, reason: 'not_found' };
		if (payment.status !== 'pending_review') return { ok: false, reason: 'already_reviewed' };

		const reviewFields = { reviewedByUserId: staffUser.id, reviewedAt: new Date() };

		if (!decision.approve) {
			await transaction
				.update(payments)
				.set({ ...reviewFields, status: 'rejected', rejectionReason: decision.rejectionReason })
				.where(eq(payments.id, paymentId));
			await recordAuditEvent(
				auditContext,
				{
					action: 'payment.bank_transfer_rejected',
					entityType: 'payment',
					entityId: paymentId,
					companyId: payment.companyId,
					details: { paymentNumber: payment.paymentNumber, rejectionReason: decision.rejectionReason }
				},
				transaction
			);
			return { ok: true };
		}

		await transaction.update(payments).set(reviewFields).where(eq(payments.id, paymentId));
		await completePayment(transaction, paymentId, auditContext, 'payment.bank_transfer_approved');
		return { ok: true };
	});
}

// ─── Completion (shared by both methods) ───────────────────────────────────

async function completePayment(
	transaction: DatabaseExecutor,
	paymentId: string,
	auditContext: AuditContext,
	auditAction: 'payment.online_completed' | 'payment.bank_transfer_approved'
): Promise<void> {
	const [payment] = await transaction.select().from(payments).where(eq(payments.id, paymentId)).for('update');
	if (!payment || payment.status === 'completed') return;

	await transaction.select({ id: companies.id }).from(companies).where(eq(companies.id, payment.companyId)).for('update');

	let allocations = await transaction
		.select()
		.from(paymentAllocations)
		.where(eq(paymentAllocations.paymentId, paymentId));

	if (payment.purpose === 'order_prepayment' && payment.orderId) {
		const [order] = await transaction.select().from(orders).where(eq(orders.id, payment.orderId)).for('update');
		if (order?.status === 'awaiting_payment') {
			await transaction.update(orders).set({ status: 'confirmed' }).where(eq(orders.id, order.id));
			const { invoiceId } = await issueInvoiceForOrder(transaction, order.id, auditContext);
			await transaction.insert(paymentAllocations).values({ paymentId, invoiceId, amountHalalas: payment.amountHalalas });
			allocations = [{ paymentId, invoiceId, amountHalalas: payment.amountHalalas }];
		}
		// If the order was cancelled meanwhile, the money still lands on the ledger as a credit balance.
	}

	const allocatedInvoiceIds = allocations.map((allocation) => allocation.invoiceId);
	const lockedInvoices = allocatedInvoiceIds.length
		? await transaction.select().from(invoices).where(inArray(invoices.id, allocatedInvoiceIds)).orderBy(asc(invoices.issuedAt)).for('update')
		: [];

	for (const invoice of lockedInvoices) {
		const allocation = allocations.find((candidate) => candidate.invoiceId === invoice.id)!;
		const remainingHalalas = invoice.totalHalalas - invoice.amountPaidHalalas;
		const appliedHalalas = Math.min(allocation.amountHalalas, Math.max(0, remainingHalalas));
		if (appliedHalalas === 0 || invoice.status === 'void') continue;

		const newAmountPaid = invoice.amountPaidHalalas + appliedHalalas;
		await transaction
			.update(invoices)
			.set({ amountPaidHalalas: newAmountPaid, status: newAmountPaid >= invoice.totalHalalas ? 'paid' : 'partially_paid' })
			.where(eq(invoices.id, invoice.id));
	}

	const methodLabel = payment.method === 'card_online' ? 'سداد إلكتروني' : 'تحويل بنكي';
	await transaction.insert(ledgerEntries).values({
		companyId: payment.companyId,
		entryType: 'payment',
		referenceNumber: payment.paymentNumber,
		descriptionAr: `${methodLabel}${lockedInvoices.length ? ` — ${lockedInvoices.map((invoice) => invoice.invoiceNumber).join('، ')}` : ''}`,
		creditHalalas: payment.amountHalalas,
		paymentId
	});

	await transaction.update(payments).set({ status: 'completed', completedAt: new Date() }).where(eq(payments.id, paymentId));

	await recordAuditEvent(
		auditContext,
		{
			action: auditAction,
			entityType: 'payment',
			entityId: paymentId,
			companyId: payment.companyId,
			details: { paymentNumber: payment.paymentNumber, amountHalalas: payment.amountHalalas, invoiceIds: allocatedInvoiceIds }
		},
		transaction
	);
}

// ─── Reading ────────────────────────────────────────────────────────────────

export async function listPaymentsForCompany(companyId: string) {
	return database
		.select({
			id: payments.id,
			paymentNumber: payments.paymentNumber,
			method: payments.method,
			status: payments.status,
			amountHalalas: payments.amountHalalas,
			createdAt: payments.createdAt,
			rejectionReason: payments.rejectionReason
		})
		.from(payments)
		.where(eq(payments.companyId, companyId))
		.orderBy(desc(payments.createdAt))
		.limit(100);
}

export async function listBankTransfersForReview(status: 'pending_review' | 'completed' | 'rejected' = 'pending_review') {
	return database
		.select({
			id: payments.id,
			paymentNumber: payments.paymentNumber,
			companyName: companies.legalName,
			companyId: payments.companyId,
			amountHalalas: payments.amountHalalas,
			bankTransferReference: payments.bankTransferReference,
			receiptOriginalFileName: payments.receiptOriginalFileName,
			submittedByName: users.fullName,
			createdAt: payments.createdAt,
			reviewedAt: payments.reviewedAt,
			rejectionReason: payments.rejectionReason,
			purpose: payments.purpose
		})
		.from(payments)
		.innerJoin(companies, eq(companies.id, payments.companyId))
		.innerJoin(users, eq(users.id, payments.submittedByUserId))
		.where(and(eq(payments.method, 'bank_transfer'), eq(payments.status, status)))
		.orderBy(status === 'pending_review' ? asc(payments.createdAt) : desc(payments.reviewedAt))
		.limit(200);
}

export async function getPaymentReceipt(paymentId: string, companyId: string | null) {
	const conditions = [eq(payments.id, paymentId)];
	if (companyId) conditions.push(eq(payments.companyId, companyId));
	const [payment] = await database
		.select({
			id: payments.id,
			companyId: payments.companyId,
			receiptStorageKey: payments.receiptStorageKey,
			receiptMimeType: payments.receiptMimeType,
			paymentNumber: payments.paymentNumber
		})
		.from(payments)
		.where(and(...conditions));
	return payment?.receiptStorageKey ? payment : null;
}
