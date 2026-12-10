import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { listOrdersForAdmin } from '#lib/server/services/adminOverviewService.ts';
import { listBankTransfersForReview } from '#lib/server/services/paymentService.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event);
	const [pendingTransfers, ordersToFulfil] = await Promise.all([
		listBankTransfersForReview('pending_review'),
		listOrdersForAdmin(['confirmed', 'out_for_delivery'])
	]);
	return { pendingTransfers: pendingTransfers.slice(0, 6), ordersToFulfil: ordersToFulfil.slice(0, 6) };
};
