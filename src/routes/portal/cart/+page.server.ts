import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { database } from '#lib/server/db/client.ts';
import { companies } from '#lib/server/db/schema.ts';
import { changeCartItemQuantity, getCart, removeCartItem } from '#lib/server/services/cartService.ts';
import { placeOrderFromCart } from '#lib/server/services/orderService.ts';
import { optionalText, parseFormSubmission, quantityField, requiredText, uuidField } from '#lib/server/validation.ts';
import { formatHalalas } from '#lib/shared/money.ts';
import { roleHasPermission } from '#lib/shared/roles.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event, 'orders:place');
	const [cart, [company]] = await Promise.all([
		getCart(currentUser.id),
		database
			.select({ addressLine: companies.addressLine, city: companies.city, approvalThresholdHalalas: companies.approvalThresholdHalalas })
			.from(companies)
			.where(eq(companies.id, currentUser.companyId))
	]);

	return {
		cart,
		defaultDeliveryAddress: [company.addressLine, company.city].filter(Boolean).join('، '),
		approvalThresholdHalalas: company.approvalThresholdHalalas,
		placerCanApprove: roleHasPermission(currentUser.role, 'orders:approve')
	};
};

const updateQuantitySchema = z.object({ productId: uuidField, quantity: quantityField });
const removeItemSchema = z.object({ productId: uuidField });
const placeOrderSchema = z.object({
	paymentMethod: z.enum(['on_account', 'pay_now'], { message: 'اختاروا طريقة الدفع' }),
	deliveryAddress: requiredText(300, 'اكتبوا عنوان التسليم'),
	purchaseOrderReference: optionalText(60),
	notes: optionalText(500)
});

export const actions: Actions = {
	updateQuantity: async (event) => {
		const currentUser = requireCompanyUser(event, 'orders:place');
		const submission = await parseFormSubmission(event.request, updateQuantitySchema);
		if (!submission.ok) return fail(400, { cartError: 'الكمية غير صحيحة.' });
		await changeCartItemQuantity(currentUser.id, submission.data.productId, submission.data.quantity, 'set');
		return { updated: true };
	},

	removeItem: async (event) => {
		const currentUser = requireCompanyUser(event, 'orders:place');
		const submission = await parseFormSubmission(event.request, removeItemSchema);
		if (submission.ok) await removeCartItem(currentUser.id, submission.data.productId);
		return { updated: true };
	},

	placeOrder: async (event) => {
		const currentUser = requireCompanyUser(event, 'orders:place');
		const submission = await parseFormSubmission(event.request, placeOrderSchema);
		if (!submission.ok) return fail(400, { fieldErrors: submission.fieldErrors, submittedValues: submission.submittedValues });

		const result = await placeOrderFromCart(currentUser, submission.data, event.locals.auditContext);
		if (!result.ok) {
			const messages = {
				empty_cart: 'السلة فارغة.',
				company_suspended: 'حساب الشركة موقوف حالياً. تواصلوا مع مدير حسابكم.',
				insufficient_credit: `قيمة الطلب تتجاوز الائتمان المتاح (${formatHalalas(result.availableCreditHalalas ?? 0)} ر.س). سدّدوا جزءاً من المستحقات أو اختاروا الدفع الفوري.`
			};
			return fail(400, { orderError: messages[result.reason], submittedValues: submission.data });
		}

		if (result.status === 'awaiting_payment') redirect(303, `/portal/pay?order=${result.orderId}`);
		redirect(303, `/portal/orders/${result.orderId}?placed=1`);
	}
};
