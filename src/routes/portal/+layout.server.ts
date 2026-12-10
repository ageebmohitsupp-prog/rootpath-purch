import { and, eq, inArray, sql } from 'drizzle-orm';
import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { database } from '#lib/server/db/client.ts';
import { invoices, orders } from '#lib/server/db/schema.ts';
import { countCartItems } from '#lib/server/services/cartService.ts';
import { getCreditSummary } from '#lib/server/services/creditService.ts';
import { roleHasPermission } from '#lib/shared/roles.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event);
	const canApproveOrders = roleHasPermission(currentUser.role, 'orders:approve');

	const [credit, cartItemCount, [counts]] = await Promise.all([
		getCreditSummary(currentUser.companyId),
		countCartItems(currentUser.id),
		database
			.select({
				openInvoiceCount: sql<number>`(select count(*)::int from ${invoices} where ${and(eq(invoices.companyId, currentUser.companyId), inArray(invoices.status, ['unpaid', 'partially_paid']))})`,
				pendingApprovalCount: sql<number>`(select count(*)::int from ${orders} where ${and(eq(orders.companyId, currentUser.companyId), eq(orders.status, 'pending_approval'))})`
			})
			.from(sql`(select 1) as one`)
	]);

	return {
		currentUser: { fullName: currentUser.fullName, role: currentUser.role, companyName: currentUser.companyName },
		permissions: {
			canApproveOrders,
			canPayInvoices: roleHasPermission(currentUser.role, 'invoices:pay')
		},
		credit,
		cartItemCount,
		openInvoiceCount: counts.openInvoiceCount,
		pendingApprovalCount: canApproveOrders ? counts.pendingApprovalCount : 0
	};
};
