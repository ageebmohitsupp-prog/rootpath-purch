import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { listOrdersForAdmin } from '#lib/server/services/adminOverviewService.ts';
import type { OrderStatus } from '#lib/server/services/orderService.ts';
import type { PageServerLoad } from './$types';

const FILTERS: Record<string, OrderStatus[] | null> = {
	to_fulfil: ['confirmed', 'out_for_delivery'],
	pending: ['pending_approval', 'awaiting_payment'],
	delivered: ['delivered'],
	all: null
};

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:manage_orders');
	const requestedFilter = event.url.searchParams.get('filter') ?? 'to_fulfil';
	const filter = requestedFilter in FILTERS ? requestedFilter : 'to_fulfil';
	return { orders: await listOrdersForAdmin(FILTERS[filter]), filter };
};
