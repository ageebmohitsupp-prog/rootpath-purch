import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { cancelOrderByCompany, decidePendingOrder, getOrderDetails } from '#lib/server/services/orderService.ts';
import { parseFormSubmission, uuidField } from '#lib/server/validation.ts';
import { roleHasPermission } from '#lib/shared/roles.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event);
	const orderId = uuidField.safeParse(event.params.orderId);
	if (!orderId.success) error(404, { message: 'الطلب غير موجود' });

	const order = await getOrderDetails(orderId.data, currentUser.companyId);
	if (!order) error(404, { message: 'الطلب غير موجود' });

	return {
		order,
		justPlaced: event.url.searchParams.has('placed'),
		canDecide: roleHasPermission(currentUser.role, 'orders:approve') && order.status === 'pending_approval',
		canCancel:
			(order.status === 'pending_approval' || order.status === 'awaiting_payment') &&
			(order.placedByUserId === currentUser.id || roleHasPermission(currentUser.role, 'orders:approve'))
	};
};

const decisionSchema = z.object({ decision: z.enum(['approve', 'reject']) });

export const actions: Actions = {
	decide: async (event) => {
		const currentUser = requireCompanyUser(event, 'orders:approve');
		const submission = await parseFormSubmission(event.request, decisionSchema);
		if (!submission.ok) return fail(400, { actionError: 'طلب غير صالح.' });

		const result = await decidePendingOrder(currentUser, event.params.orderId, submission.data.decision, event.locals.auditContext);
		if (!result.ok) {
			const messages = {
				not_found: 'الطلب غير موجود.',
				not_pending: 'تم اتخاذ قرار في هذا الطلب مسبقاً.',
				insufficient_credit: 'الائتمان المتاح لا يكفي لاعتماد هذا الطلب.'
			};
			return fail(400, { actionError: messages[result.reason] });
		}
		return { decisionSaved: submission.data.decision };
	},

	cancel: async (event) => {
		const currentUser = requireCompanyUser(event, 'orders:place');
		const cancelled = await cancelOrderByCompany(currentUser, event.params.orderId, event.locals.auditContext);
		if (!cancelled) return fail(400, { actionError: 'لا يمكن إلغاء هذا الطلب الآن.' });
		return { cancelled: true };
	}
};
