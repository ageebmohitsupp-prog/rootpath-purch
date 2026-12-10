/**
 * Placing, approving and tracking orders.
 *
 * Flow:
 *   cart ──place──▶ pending_approval (above company threshold, placed by a buyer)
 *                └▶ confirmed + invoice    (on account, within threshold)
 *                └▶ awaiting_payment       (pay now: invoice issued once paid)
 */
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { database } from '../db/client';
import { invoices, orderItems, orders, users } from '../db/schema';
import { recordAuditEvent, type AuditContext } from '../security/auditLog';
import type { CompanyUser } from '../auth/guards';
import { clearCart, getCart } from './cartService';
import { getCreditSummary, lockCompanyForCreditChange } from './creditService';
import { generateDocumentNumber } from './documentNumbering';
import { issueInvoiceForOrder } from './invoiceService';
import { roleHasPermission } from '../../shared/roles';

export type OrderStatus = (typeof orders.$inferSelect)['status'];
export type OrderPaymentMethod = (typeof orders.$inferSelect)['paymentMethod'];

export interface PlaceOrderInput {
	paymentMethod: OrderPaymentMethod;
	deliveryAddress: string;
	purchaseOrderReference: string | null;
	notes: string | null;
}

export type PlaceOrderResult =
	| { ok: true; orderId: string; orderNumber: string; status: OrderStatus; totalHalalas: number }
	| { ok: false; reason: 'empty_cart' | 'insufficient_credit' | 'company_suspended'; availableCreditHalalas?: number };

export function decideInitialOrderStatus(input: {
	paymentMethod: OrderPaymentMethod;
	orderTotalHalalas: number;
	approvalThresholdHalalas: number | null;
	placedByUserCanApprove: boolean;
}): OrderStatus {
	const exceedsApprovalThreshold =
		input.approvalThresholdHalalas !== null && input.orderTotalHalalas > input.approvalThresholdHalalas;
	if (exceedsApprovalThreshold && !input.placedByUserCanApprove) return 'pending_approval';
	return input.paymentMethod === 'pay_now' ? 'awaiting_payment' : 'confirmed';
}

export async function placeOrderFromCart(
	currentUser: CompanyUser,
	input: PlaceOrderInput,
	auditContext: AuditContext
): Promise<PlaceOrderResult> {
	return database.transaction(async (transaction) => {
		const company = await lockCompanyForCreditChange(transaction, currentUser.companyId);
		if (company.status !== 'active') return { ok: false, reason: 'company_suspended' };

		const cart = await getCart(currentUser.id, transaction);
		if (cart.lines.length === 0) return { ok: false, reason: 'empty_cart' };

		if (input.paymentMethod === 'on_account') {
			const credit = await getCreditSummary(company.id, transaction);
			if (cart.totals.totalHalalas > credit.availableHalalas) {
				return { ok: false, reason: 'insufficient_credit', availableCreditHalalas: credit.availableHalalas };
			}
		}

		const status = decideInitialOrderStatus({
			paymentMethod: input.paymentMethod,
			orderTotalHalalas: cart.totals.totalHalalas,
			approvalThresholdHalalas: company.approvalThresholdHalalas,
			placedByUserCanApprove: roleHasPermission(currentUser.role, 'orders:approve')
		});

		const orderNumber = await generateDocumentNumber(transaction, 'order');
		const [createdOrder] = await transaction
			.insert(orders)
			.values({
				orderNumber,
				companyId: company.id,
				placedByUserId: currentUser.id,
				status,
				paymentMethod: input.paymentMethod,
				purchaseOrderReference: input.purchaseOrderReference,
				deliveryAddress: input.deliveryAddress,
				notes: input.notes,
				...cart.totals
			})
			.returning({ id: orders.id });

		await transaction.insert(orderItems).values(
			cart.lines.map((line) => ({
				orderId: createdOrder.id,
				productId: line.productId,
				productNameSnapshot: line.nameAr,
				skuSnapshot: line.sku,
				unitLabelSnapshot: line.unitLabelAr,
				unitPriceHalalas: line.unitPriceHalalas,
				quantity: line.quantity,
				lineSubtotalHalalas: line.lineSubtotalHalalas,
				lineVatHalalas: line.lineVatHalalas,
				lineTotalHalalas: line.lineTotalHalalas
			}))
		);

		await clearCart(currentUser.id, transaction);

		await recordAuditEvent(
			auditContext,
			{
				action: 'order.placed',
				entityType: 'order',
				entityId: createdOrder.id,
				companyId: company.id,
				details: { orderNumber, status, paymentMethod: input.paymentMethod, totalHalalas: cart.totals.totalHalalas }
			},
			transaction
		);

		if (status === 'confirmed') {
			await issueInvoiceForOrder(transaction, createdOrder.id, auditContext);
		}

		return { ok: true, orderId: createdOrder.id, orderNumber, status, totalHalalas: cart.totals.totalHalalas };
	});
}

export type OrderDecisionResult = { ok: true; newStatus: OrderStatus } | { ok: false; reason: 'not_found' | 'not_pending' | 'insufficient_credit' };

/** Finance approval of an order that exceeded the company's threshold. */
export async function decidePendingOrder(
	currentUser: CompanyUser,
	orderId: string,
	decision: 'approve' | 'reject',
	auditContext: AuditContext
): Promise<OrderDecisionResult> {
	return database.transaction(async (transaction) => {
		await lockCompanyForCreditChange(transaction, currentUser.companyId);

		const [order] = await transaction
			.select()
			.from(orders)
			.where(and(eq(orders.id, orderId), eq(orders.companyId, currentUser.companyId)))
			.for('update');
		if (!order) return { ok: false, reason: 'not_found' };
		if (order.status !== 'pending_approval') return { ok: false, reason: 'not_pending' };

		let newStatus: OrderStatus;
		if (decision === 'reject') {
			newStatus = 'rejected';
		} else {
			if (order.paymentMethod === 'on_account') {
				// The order is already counted as "reserved", so credit only needs to be non-negative.
				const credit = await getCreditSummary(currentUser.companyId, transaction);
				if (credit.usedHalalas > credit.creditLimitHalalas) return { ok: false, reason: 'insufficient_credit' };
			}
			newStatus = order.paymentMethod === 'pay_now' ? 'awaiting_payment' : 'confirmed';
		}

		await transaction
			.update(orders)
			.set({ status: newStatus, decidedByUserId: currentUser.id, decidedAt: new Date() })
			.where(eq(orders.id, orderId));

		await recordAuditEvent(
			auditContext,
			{
				action: decision === 'approve' ? 'order.approved' : 'order.rejected',
				entityType: 'order',
				entityId: orderId,
				companyId: order.companyId,
				details: { orderNumber: order.orderNumber, totalHalalas: order.totalHalalas }
			},
			transaction
		);

		if (newStatus === 'confirmed') await issueInvoiceForOrder(transaction, orderId, auditContext);
		return { ok: true, newStatus };
	});
}

/** A company can cancel its own order only before an invoice exists. */
export async function cancelOrderByCompany(currentUser: CompanyUser, orderId: string, auditContext: AuditContext): Promise<boolean> {
	return database.transaction(async (transaction) => {
		const [order] = await transaction
			.select()
			.from(orders)
			.where(and(eq(orders.id, orderId), eq(orders.companyId, currentUser.companyId)))
			.for('update');
		const isCancellable = order && (order.status === 'pending_approval' || order.status === 'awaiting_payment');
		const isOwnOrderOrApprover = order && (order.placedByUserId === currentUser.id || roleHasPermission(currentUser.role, 'orders:approve'));
		if (!isCancellable || !isOwnOrderOrApprover) return false;

		const hasPaymentInProgress = await transaction.execute(
			sql`select 1 from payments where order_id = ${orderId} and status = 'pending_review' limit 1`
		);
		if (hasPaymentInProgress.length > 0 && order.status === 'awaiting_payment') return false;

		await transaction.update(orders).set({ status: 'cancelled' }).where(eq(orders.id, orderId));
		await recordAuditEvent(
			auditContext,
			{ action: 'order.cancelled', entityType: 'order', entityId: orderId, companyId: order.companyId, details: { orderNumber: order.orderNumber } },
			transaction
		);
		return true;
	});
}

// ─── Reading ────────────────────────────────────────────────────────────────

export async function listOrdersForCompany(companyId: string, statusFilter?: OrderStatus[]) {
	const conditions = [eq(orders.companyId, companyId)];
	if (statusFilter?.length) conditions.push(inArray(orders.status, statusFilter));

	return database
		.select({
			id: orders.id,
			orderNumber: orders.orderNumber,
			status: orders.status,
			paymentMethod: orders.paymentMethod,
			totalHalalas: orders.totalHalalas,
			createdAt: orders.createdAt,
			purchaseOrderReference: orders.purchaseOrderReference,
			placedByName: users.fullName,
			placedByUserId: orders.placedByUserId,
			invoiceId: invoices.id,
			invoiceNumber: invoices.invoiceNumber,
			itemCount: sql<number>`(select count(*)::int from order_items oi where oi.order_id = ${orders.id})`
		})
		.from(orders)
		.innerJoin(users, eq(users.id, orders.placedByUserId))
		.leftJoin(invoices, eq(invoices.orderId, orders.id))
		.where(and(...conditions))
		.orderBy(desc(orders.createdAt))
		.limit(300);
}

export async function getOrderDetails(orderId: string, companyId: string | null) {
	const conditions = [eq(orders.id, orderId)];
	if (companyId) conditions.push(eq(orders.companyId, companyId));

	const [order] = await database
		.select({ order: orders, placedByName: users.fullName, invoiceId: invoices.id, invoiceNumber: invoices.invoiceNumber })
		.from(orders)
		.innerJoin(users, eq(users.id, orders.placedByUserId))
		.leftJoin(invoices, eq(invoices.orderId, orders.id))
		.where(and(...conditions));
	if (!order) return null;

	const lines = await database.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.id));
	return { ...order.order, placedByName: order.placedByName, invoiceId: order.invoiceId, invoiceNumber: order.invoiceNumber, lines };
}

/** Fulfilment progress, changed by Rootpath staff. */
const FULFILMENT_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
	confirmed: ['out_for_delivery', 'cancelled'],
	out_for_delivery: ['delivered']
};

export async function updateFulfilmentStatus(orderId: string, nextStatus: OrderStatus, auditContext: AuditContext): Promise<boolean> {
	return database.transaction(async (transaction) => {
		const [order] = await transaction.select().from(orders).where(eq(orders.id, orderId)).for('update');
		if (!order || !FULFILMENT_TRANSITIONS[order.status]?.includes(nextStatus)) return false;
		// A confirmed order already has an invoice; cancelling it needs a credit note, which is an accounting step done separately.
		if (nextStatus === 'cancelled') return false;

		await transaction.update(orders).set({ status: nextStatus }).where(eq(orders.id, orderId));
		await recordAuditEvent(
			auditContext,
			{
				action: 'order.status_changed',
				entityType: 'order',
				entityId: orderId,
				companyId: order.companyId,
				details: { orderNumber: order.orderNumber, fromStatus: order.status, toStatus: nextStatus }
			},
			transaction
		);
		return true;
	});
}

export function allowedNextFulfilmentStatuses(currentStatus: OrderStatus): OrderStatus[] {
	return (FULFILMENT_TRANSITIONS[currentStatus] ?? []).filter((status) => status !== 'cancelled');
}
