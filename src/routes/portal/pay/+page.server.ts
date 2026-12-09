import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { bankTransferDetails } from '#lib/server/config.ts';
import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { isOnlinePaymentEnabled } from '#lib/server/payments/moyasarGateway.ts';
import { consumeRateLimit, RATE_LIMIT_RULES } from '#lib/server/security/rateLimiter.ts';
import { previewPaymentTarget, startOnlinePayment, submitBankTransfer, type PaymentTarget } from '#lib/server/services/paymentService.ts';
import { MAX_RECEIPT_SIZE_BYTES } from '#lib/server/storage/receiptStorage.ts';
import { requiredText, uuidField } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

/** The payment target always comes from the URL (?invoice=…&invoice=… or ?order=…) and is re-validated on every request. */
function readPaymentTarget(url: URL): PaymentTarget | null {
	const orderId = url.searchParams.get('order');
	if (orderId) {
		const parsedOrderId = uuidField.safeParse(orderId);
		return parsedOrderId.success ? { kind: 'order', orderId: parsedOrderId.data } : null;
	}
	const invoiceIds = url.searchParams
		.getAll('invoice')
		.slice(0, 50)
		.filter((invoiceId) => uuidField.safeParse(invoiceId).success);
	return invoiceIds.length ? { kind: 'invoices', invoiceIds } : null;
}

export const load: PageServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event, 'invoices:pay');
	const target = readPaymentTarget(event.url);
	if (!target) redirect(303, '/portal/invoices');

	const preview = await previewPaymentTarget(currentUser.companyId, target);
	if (!preview) error(404, { message: 'لا يوجد مبلغ مستحق للدفع هنا. ربما سُدد مسبقاً.' });

	return {
		preview,
		bankTransferDetails,
		isOnlinePaymentEnabled: isOnlinePaymentEnabled(),
		maxReceiptSizeMegabytes: MAX_RECEIPT_SIZE_BYTES / 1024 / 1024
	};
};

const bankTransferSchema = z.object({ bankTransferReference: requiredText(80, 'اكتبوا رقم مرجع التحويل') });

export const actions: Actions = {
	payOnline: async (event) => {
		const currentUser = requireCompanyUser(event, 'invoices:pay');
		const rateLimit = consumeRateLimit(RATE_LIMIT_RULES.paymentStartByUser, currentUser.id);
		if (!rateLimit.isAllowed) return fail(429, { paymentError: 'محاولات دفع كثيرة. حاولوا بعد قليل.' });

		const target = readPaymentTarget(event.url);
		if (!target || !isOnlinePaymentEnabled()) return fail(400, { paymentError: 'الدفع الإلكتروني غير متاح حالياً.' });

		const result = await startOnlinePayment(currentUser, target, event.locals.auditContext);
		if (!result.ok) {
			const message = result.reason === 'nothing_to_pay' ? 'لا يوجد مبلغ مستحق.' : 'تعذر الاتصال ببوابة الدفع. حاولوا مرة أخرى.';
			return fail(400, { paymentError: message });
		}
		redirect(303, result.redirectUrl);
	},

	submitBankTransfer: async (event) => {
		const currentUser = requireCompanyUser(event, 'invoices:pay');
		const rateLimit = consumeRateLimit(RATE_LIMIT_RULES.receiptUploadByUser, currentUser.id);
		if (!rateLimit.isAllowed) return fail(429, { transferError: 'رفعتم إيصالات كثيرة. حاولوا بعد ساعة.' });

		const target = readPaymentTarget(event.url);
		if (!target) return fail(400, { transferError: 'طلب غير صالح.' });

		const formData = await event.request.formData();
		const parsed = bankTransferSchema.safeParse({ bankTransferReference: formData.get('bankTransferReference') ?? '' });
		if (!parsed.success) return fail(400, { transferError: parsed.error.issues[0].message });

		const receipt = formData.get('receipt');
		const result = await submitBankTransfer(
			currentUser,
			target,
			parsed.data.bankTransferReference,
			receipt instanceof File ? receipt : null,
			event.locals.auditContext
		);
		if (!result.ok) {
			const messages = {
				nothing_to_pay: 'لا يوجد مبلغ مستحق.',
				missing: 'أرفقوا صورة أو ملف PDF لإيصال التحويل.',
				too_large: 'حجم الملف أكبر من 10 ميجابايت.',
				unsupported_type: 'نوع الملف غير مدعوم. استخدموا PDF أو JPG أو PNG أو WEBP.'
			};
			return fail(400, { transferError: messages[result.reason] });
		}
		redirect(303, '/portal/invoices?payment=submitted');
	}
};
