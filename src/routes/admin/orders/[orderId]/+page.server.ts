import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { allowedNextFulfilmentStatuses, getOrderDetails, updateFulfilmentStatus } from '#lib/server/services/orderService.ts';
import { parseFormSubmission, uuidField } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:manage_orders');
	const orderId = uuidField.safeParse(event.params.orderId);
	if (!orderId.success) error(404, { message: 'الطلب غير موجود' });
	const order = await getOrderDetails(orderId.data, null);
	if (!order) error(404, { message: 'الطلب غير موجود' });
	return { order, nextStatuses: allowedNextFulfilmentStatuses(order.status) };
};

export const actions: Actions = {
	updateStatus: async (event) => {
		requirePlatformStaff(event, 'admin:manage_orders');
		const submission = await parseFormSubmission(event.request, z.object({ nextStatus: z.enum(['out_for_delivery', 'delivered']) }));
		if (!submission.ok) return fail(400, { statusError: 'حالة غير صالحة.' });
		const updated = await updateFulfilmentStatus(event.params.orderId, submission.data.nextStatus, event.locals.auditContext);
		if (!updated) return fail(400, { statusError: 'لا يمكن نقل الطلب لهذه الحالة.' });
		return { statusUpdated: true };
	}
};
