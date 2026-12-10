import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { calculateAgingBuckets, listInvoicesForCompany, type InvoiceListFilter } from '#lib/server/services/invoiceService.ts';
import { listPaymentsForCompany } from '#lib/server/services/paymentService.ts';
import type { PageServerLoad } from './$types';

const FILTERS: InvoiceListFilter[] = ['all', 'open', 'overdue', 'paid'];

export const load: PageServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event, 'invoices:view');
	const requestedFilter = event.url.searchParams.get('filter') as InvoiceListFilter;
	const filter = FILTERS.includes(requestedFilter) ? requestedFilter : 'open';

	const [invoices, allOpenInvoices, recentPayments] = await Promise.all([
		listInvoicesForCompany(currentUser.companyId, filter),
		listInvoicesForCompany(currentUser.companyId, 'open'),
		listPaymentsForCompany(currentUser.companyId)
	]);

	return {
		invoices,
		filter,
		aging: calculateAgingBuckets(allOpenInvoices),
		recentPayments: recentPayments.slice(0, 8),
		paymentNotice: event.url.searchParams.get('payment')
	};
};
