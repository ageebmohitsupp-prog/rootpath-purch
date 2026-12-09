import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { database } from '../db/client';
import { accountRequests, auditLogs, companies, invoices, orders, payments, users } from '../db/schema';

export async function getAdminOverview() {
	const [counts] = await database
		.select({
			pendingAccountRequests: sql<number>`(select count(*)::int from ${accountRequests} where status = 'pending')`,
			pendingBankTransfers: sql<number>`(select count(*)::int from ${payments} where status = 'pending_review')`,
			activeCompanies: sql<number>`(select count(*)::int from ${companies} where status = 'active')`,
			ordersToFulfil: sql<number>`(select count(*)::int from ${orders} where status in ('confirmed', 'out_for_delivery'))`,
			totalReceivablesHalalas: sql<string>`(select coalesce(sum(total_halalas - amount_paid_halalas), 0) from ${invoices} where status in ('unpaid', 'partially_paid'))`,
			salesThisMonthHalalas: sql<string>`(select coalesce(sum(total_halalas), 0) from ${invoices} where issued_at >= date_trunc('month', now() at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh')`
		})
		.from(sql`(select 1) as one`);
	return {
		...counts,
		totalReceivablesHalalas: Number(counts.totalReceivablesHalalas),
		salesThisMonthHalalas: Number(counts.salesThisMonthHalalas)
	};
}

export async function listOrdersForAdmin(statusFilter: (typeof orders.$inferSelect)['status'][] | null) {
	return database
		.select({
			id: orders.id,
			orderNumber: orders.orderNumber,
			companyName: companies.legalName,
			status: orders.status,
			paymentMethod: orders.paymentMethod,
			totalHalalas: orders.totalHalalas,
			createdAt: orders.createdAt,
			invoiceNumber: invoices.invoiceNumber,
			invoiceId: invoices.id
		})
		.from(orders)
		.innerJoin(companies, eq(companies.id, orders.companyId))
		.leftJoin(invoices, eq(invoices.orderId, orders.id))
		.where(statusFilter ? inArray(orders.status, statusFilter) : undefined)
		.orderBy(desc(orders.createdAt))
		.limit(300);
}

export async function listAuditLog(filters: { entityType?: string; companyId?: string }, limit = 200) {
	const conditions = [];
	if (filters.entityType) conditions.push(eq(auditLogs.entityType, filters.entityType));
	if (filters.companyId) conditions.push(eq(auditLogs.companyId, filters.companyId));
	return database
		.select({
			id: auditLogs.id,
			action: auditLogs.action,
			entityType: auditLogs.entityType,
			entityId: auditLogs.entityId,
			details: auditLogs.details,
			ipAddress: auditLogs.ipAddress,
			createdAt: auditLogs.createdAt,
			actorName: users.fullName,
			actorRole: auditLogs.actorRole
		})
		.from(auditLogs)
		.leftJoin(users, eq(users.id, auditLogs.actorUserId))
		.where(conditions.length ? and(...conditions) : undefined)
		.orderBy(desc(auditLogs.id))
		.limit(limit);
}
