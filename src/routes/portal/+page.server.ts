import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { getFrequentlyOrderedProducts, getMonthlySpending, getSpendingByCategory } from '#lib/server/services/dashboardService.ts';
import { calculateAgingBuckets, listInvoicesForCompany } from '#lib/server/services/invoiceService.ts';
import { listOrdersForCompany } from '#lib/server/services/orderService.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event);
	const companyId = currentUser.companyId;

	const [monthlySpending, spendingByCategory, recentOrders, openInvoices, frequentlyOrderedProducts] = await Promise.all([
		getMonthlySpending(companyId, 6),
		getSpendingByCategory(companyId),
		listOrdersForCompany(companyId),
		listInvoicesForCompany(companyId, 'open'),
		getFrequentlyOrderedProducts(companyId, 4)
	]);

	const nextDueInvoice = [...openInvoices].sort((first, second) => first.dueDate.localeCompare(second.dueDate))[0] ?? null;

	return {
		monthlySpending,
		spendingByCategory,
		recentOrders: recentOrders.slice(0, 5),
		invoicesNeedingAction: openInvoices.slice(0, 5),
		aging: calculateAgingBuckets(openInvoices),
		nextDueDate: nextDueInvoice?.dueDate ?? null,
		frequentlyOrderedProducts
	};
};
