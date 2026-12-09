import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { listOrdersForCompany, type OrderStatus } from '#lib/server/services/orderService.ts';
import type { PageServerLoad } from './$types';

const STATUS_FILTERS: Record<string, OrderStatus[]> = {
	pending_approval: ['pending_approval'],
	in_progress: ['awaiting_payment', 'confirmed', 'out_for_delivery'],
	delivered: ['delivered'],
	closed: ['rejected', 'cancelled']
};

export const load: PageServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event);
	const statusFilterKey = event.url.searchParams.get('status') ?? 'all';
	const orders = await listOrdersForCompany(currentUser.companyId, STATUS_FILTERS[statusFilterKey]);
	return { orders, statusFilterKey: STATUS_FILTERS[statusFilterKey] ? statusFilterKey : 'all' };
};
