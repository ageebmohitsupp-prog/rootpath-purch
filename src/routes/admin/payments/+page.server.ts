import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { listBankTransfersForReview, reviewBankTransfer } from '#lib/server/services/paymentService.ts';
import { cleanText, parseFormSubmission, uuidField } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

const VIEWS = ['pending_review', 'completed', 'rejected'] as const;

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:review_payments');
	const requestedView = event.url.searchParams.get('view') as (typeof VIEWS)[number];
	const view = VIEWS.includes(requestedView) ? requestedView : 'pending_review';
	return { transfers: await listBankTransfersForReview(view), view };
};

const reviewSchema = z.discriminatedUnion('decision', [
	z.object({ paymentId: uuidField, decision: z.literal('approve') }),
	z.object({
		paymentId: uuidField,
		decision: z.literal('reject'),
		rejectionReason: cleanText(300).pipe(z.string().min(3, 'اكتبوا سبب الرفض ليظهر للعميل'))
	})
]);

export const actions: Actions = {
	review: async (event) => {
		const staffUser = requirePlatformStaff(event, 'admin:review_payments');
		const submission = await parseFormSubmission(event.request, reviewSchema);
		if (!submission.ok) return fail(400, { reviewError: Object.values(submission.fieldErrors)[0] });

		const decision =
			submission.data.decision === 'approve'
				? ({ approve: true } as const)
				: ({ approve: false, rejectionReason: submission.data.rejectionReason } as const);
		const result = await reviewBankTransfer(staffUser, submission.data.paymentId, decision, event.locals.auditContext);
		if (!result.ok) {
			return fail(400, { reviewError: result.reason === 'already_reviewed' ? 'تمت مراجعة هذا التحويل مسبقاً.' : 'التحويل غير موجود.' });
		}
		return { reviewed: submission.data.decision };
	}
};
