/**
 * Tax invoices (ZATCA) and their ledger postings.
 */
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { sellerIdentity } from '../config';
import { database, type DatabaseExecutor } from '../db/client';
import { companies, invoices, ledgerEntries, orderItems, orders, type PartySnapshot } from '../db/schema';
import { recordAuditEvent, type AuditContext } from '../security/auditLog';
import { buildZatcaQrPayload } from '../zatca/qrCode';
import { computeInvoiceHash, INITIAL_PREVIOUS_INVOICE_HASH } from '../zatca/invoiceHash';
import { formatDocumentNumber, nextSequenceValue } from './documentNumbering';
import { addDays, daysBetween, toIsoDateString } from '../../shared/dates';
import { halalasToRiyals } from '../../shared/money';

/** Serialises invoice issuing across all servers so the hash chain stays linear. */
const INVOICE_CHAIN_LOCK_KEY = 7_300_001;

export async function issueInvoiceForOrder(
	transaction: DatabaseExecutor,
	orderId: string,
	auditContext: AuditContext
): Promise<{ invoiceId: string; invoiceNumber: string }> {
	await transaction.execute(sql`select pg_advisory_xact_lock(${INVOICE_CHAIN_LOCK_KEY})`);

	const [order] = await transaction.select().from(orders).where(eq(orders.id, orderId));
	if (!order) throw new Error(`Order ${orderId} not found`);

	const [existingInvoice] = await transaction
		.select({ id: invoices.id, invoiceNumber: invoices.invoiceNumber })
		.from(invoices)
		.where(eq(invoices.orderId, orderId));
	if (existingInvoice) return { invoiceId: existingInvoice.id, invoiceNumber: existingInvoice.invoiceNumber };

	const [company] = await transaction.select().from(companies).where(eq(companies.id, order.companyId));
	const lineItems = await transaction.select().from(orderItems).where(eq(orderItems.orderId, orderId));

	const [lastInvoice] = await transaction
		.select({ invoiceHash: invoices.invoiceHash })
		.from(invoices)
		.orderBy(desc(invoices.invoiceCounterValue))
		.limit(1);

	const issuedAt = new Date();
	const invoiceCounterValue = await nextSequenceValue(transaction, 'invoice');
	const invoiceNumber = formatDocumentNumber('invoice', invoiceCounterValue, issuedAt);
	const zatcaUuid = crypto.randomUUID();
	const previousInvoiceHash = lastInvoice?.invoiceHash ?? INITIAL_PREVIOUS_INVOICE_HASH;

	const sellerSnapshot: PartySnapshot = {
		legalName: sellerIdentity.legalName,
		vatNumber: sellerIdentity.vatNumber,
		commercialRegistration: sellerIdentity.commercialRegistration,
		address: sellerIdentity.address
	};
	const buyerSnapshot: PartySnapshot = {
		legalName: company.legalName,
		vatNumber: company.vatNumber,
		commercialRegistration: company.commercialRegistrationNumber,
		address: [company.addressLine, company.city].filter(Boolean).join('، ')
	};

	const zatcaQrPayload = buildZatcaQrPayload({
		sellerName: sellerSnapshot.legalName,
		sellerVatNumber: sellerIdentity.vatNumber,
		issuedAt,
		totalWithVat: halalasToRiyals(order.totalHalalas).toFixed(2),
		vatTotal: halalasToRiyals(order.vatHalalas).toFixed(2)
	});

	const invoiceHash = computeInvoiceHash({
		invoiceNumber,
		invoiceCounterValue,
		zatcaUuid,
		issuedAt,
		sellerVatNumber: sellerIdentity.vatNumber,
		buyerVatNumber: company.vatNumber,
		subtotalHalalas: order.subtotalHalalas,
		vatHalalas: order.vatHalalas,
		totalHalalas: order.totalHalalas,
		lineItems: lineItems.map((line) => ({
			sku: line.skuSnapshot,
			quantity: line.quantity,
			unitPriceHalalas: line.unitPriceHalalas,
			lineTotalHalalas: line.lineTotalHalalas
		})),
		previousInvoiceHash
	});

	const [createdInvoice] = await transaction
		.insert(invoices)
		.values({
			invoiceNumber,
			invoiceCounterValue,
			zatcaUuid,
			orderId,
			companyId: order.companyId,
			issuedAt,
			dueDate: toIsoDateString(addDays(issuedAt, company.paymentTermDays)),
			subtotalHalalas: order.subtotalHalalas,
			vatHalalas: order.vatHalalas,
			totalHalalas: order.totalHalalas,
			sellerSnapshot,
			buyerSnapshot,
			zatcaQrPayload,
			previousInvoiceHash,
			invoiceHash
		})
		.returning({ id: invoices.id });

	await transaction.insert(ledgerEntries).values({
		companyId: order.companyId,
		entryType: 'invoice',
		entryDate: issuedAt,
		referenceNumber: invoiceNumber,
		descriptionAr: `فاتورة ضريبية للطلب ${order.orderNumber}`,
		debitHalalas: order.totalHalalas,
		invoiceId: createdInvoice.id
	});

	await recordAuditEvent(
		auditContext,
		{
			action: 'invoice.issued',
			entityType: 'invoice',
			entityId: createdInvoice.id,
			companyId: order.companyId,
			details: { invoiceNumber, orderNumber: order.orderNumber, totalHalalas: order.totalHalalas }
		},
		transaction
	);

	return { invoiceId: createdInvoice.id, invoiceNumber };
}

// ─── Reading ────────────────────────────────────────────────────────────────

export type InvoiceListFilter = 'all' | 'open' | 'overdue' | 'paid';

export interface InvoiceListItem {
	id: string;
	invoiceNumber: string;
	orderNumber: string;
	issuedAt: Date;
	dueDate: string;
	totalHalalas: number;
	amountPaidHalalas: number;
	outstandingHalalas: number;
	status: 'unpaid' | 'partially_paid' | 'paid' | 'void';
	daysOverdue: number;
	hasPendingBankTransfer: boolean;
}

export async function listInvoicesForCompany(companyId: string, filter: InvoiceListFilter = 'all'): Promise<InvoiceListItem[]> {
	const rows = await database
		.select({
			id: invoices.id,
			invoiceNumber: invoices.invoiceNumber,
			orderNumber: orders.orderNumber,
			issuedAt: invoices.issuedAt,
			dueDate: invoices.dueDate,
			totalHalalas: invoices.totalHalalas,
			amountPaidHalalas: invoices.amountPaidHalalas,
			status: invoices.status,
			hasPendingBankTransfer: sql<boolean>`exists (
				select 1 from payment_allocations pa
				join payments p on p.id = pa.payment_id
				where pa.invoice_id = ${invoices.id} and p.status = 'pending_review'
			)`
		})
		.from(invoices)
		.innerJoin(orders, eq(orders.id, invoices.orderId))
		.where(eq(invoices.companyId, companyId))
		.orderBy(desc(invoices.issuedAt))
		.limit(500);

	const today = new Date();
	const items = rows.map((row) => {
		const outstandingHalalas = row.totalHalalas - row.amountPaidHalalas;
		const isOpen = row.status === 'unpaid' || row.status === 'partially_paid';
		const daysOverdue = isOpen ? Math.max(0, daysBetween(new Date(`${row.dueDate}T23:59:59+03:00`), today)) : 0;
		return { ...row, outstandingHalalas, daysOverdue };
	});

	switch (filter) {
		case 'open':
			return items.filter((item) => item.status === 'unpaid' || item.status === 'partially_paid');
		case 'overdue':
			return items.filter((item) => item.daysOverdue > 0);
		case 'paid':
			return items.filter((item) => item.status === 'paid');
		default:
			return items;
	}
}

export interface AgingBuckets {
	notYetDueHalalas: number;
	overdue1To30Halalas: number;
	overdue31To60Halalas: number;
	overdueOver60Halalas: number;
	totalOutstandingHalalas: number;
}

export function calculateAgingBuckets(openInvoices: Pick<InvoiceListItem, 'outstandingHalalas' | 'daysOverdue'>[]): AgingBuckets {
	const buckets: AgingBuckets = {
		notYetDueHalalas: 0,
		overdue1To30Halalas: 0,
		overdue31To60Halalas: 0,
		overdueOver60Halalas: 0,
		totalOutstandingHalalas: 0
	};
	for (const invoice of openInvoices) {
		buckets.totalOutstandingHalalas += invoice.outstandingHalalas;
		if (invoice.daysOverdue === 0) buckets.notYetDueHalalas += invoice.outstandingHalalas;
		else if (invoice.daysOverdue <= 30) buckets.overdue1To30Halalas += invoice.outstandingHalalas;
		else if (invoice.daysOverdue <= 60) buckets.overdue31To60Halalas += invoice.outstandingHalalas;
		else buckets.overdueOver60Halalas += invoice.outstandingHalalas;
	}
	return buckets;
}

/**
 * Loads one invoice with its lines. Passing `companyId` scopes the lookup to
 * that company, so a customer can never open another company's invoice by
 * guessing its id (IDOR protection). Staff pass `null`.
 */
export async function getInvoiceDetails(invoiceId: string, companyId: string | null) {
	const conditions = [eq(invoices.id, invoiceId)];
	if (companyId) conditions.push(eq(invoices.companyId, companyId));

	const [invoice] = await database
		.select({ invoice: invoices, orderNumber: orders.orderNumber, purchaseOrderReference: orders.purchaseOrderReference })
		.from(invoices)
		.innerJoin(orders, eq(orders.id, invoices.orderId))
		.where(and(...conditions));
	if (!invoice) return null;

	const lines = await database
		.select()
		.from(orderItems)
		.where(eq(orderItems.orderId, invoice.invoice.orderId))
		.orderBy(asc(orderItems.id));

	return { ...invoice.invoice, orderNumber: invoice.orderNumber, purchaseOrderReference: invoice.purchaseOrderReference, lines };
}

export async function findOpenInvoicesForCompany(executor: DatabaseExecutor, companyId: string, invoiceIds: string[]) {
	if (invoiceIds.length === 0) return [];
	return executor
		.select()
		.from(invoices)
		.where(
			and(
				eq(invoices.companyId, companyId),
				inArray(invoices.id, invoiceIds),
				inArray(invoices.status, ['unpaid', 'partially_paid'])
			)
		);
}
