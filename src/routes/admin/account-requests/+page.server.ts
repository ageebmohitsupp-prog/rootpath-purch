import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { approveAccountRequest, EXPECTED_VOLUME_LABELS_AR, listAccountRequests, rejectAccountRequest } from '#lib/server/services/accountRequestService.ts';
import { optionalRiyalAmountField, parseFormSubmission, requiredText, riyalAmountField, uuidField, vatNumberField } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

const VIEWS = ['pending', 'approved', 'rejected'] as const;

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:manage_companies');
	const requestedView = event.url.searchParams.get('view') as (typeof VIEWS)[number];
	const view = VIEWS.includes(requestedView) ? requestedView : 'pending';
	return { accountRequests: await listAccountRequests(view), view, volumeLabels: EXPECTED_VOLUME_LABELS_AR };
};

const approveSchema = z.object({
	requestId: uuidField,
	legalName: requiredText(160),
	vatNumber: z.union([z.literal('').transform(() => null), vatNumberField]),
	city: requiredText(80),
	addressLine: requiredText(200),
	creditLimit: riyalAmountField,
	paymentTermDays: z.coerce.number().int().min(0).max(180),
	approvalThreshold: optionalRiyalAmountField
});

export const actions: Actions = {
	approve: async (event) => {
		const staffUser = requirePlatformStaff(event, 'admin:manage_credit_limits');
		const submission = await parseFormSubmission(event.request, approveSchema);
		if (!submission.ok) {
			return fail(400, { requestId: submission.submittedValues.requestId, fieldErrors: submission.fieldErrors });
		}
		const { creditLimit, approvalThreshold, ...companyFields } = submission.data;
		const result = await approveAccountRequest(
			staffUser,
			{ ...companyFields, creditLimitHalalas: creditLimit, approvalThresholdHalalas: approvalThreshold },
			event.locals.auditContext
		);
		if (!result.ok) {
			const messages = {
				not_found: 'الطلب غير موجود.',
				already_reviewed: 'تمت مراجعة الطلب مسبقاً.',
				duplicate_company: 'توجد شركة مسجلة بنفس رقم السجل التجاري.',
				duplicate_email: 'البريد الإلكتروني مستخدم لحساب آخر.'
			};
			return fail(400, { requestId: submission.data.requestId, formError: messages[result.reason] });
		}
		return { createdAccount: { companyId: result.companyId, email: result.adminEmail, temporaryPassword: result.temporaryPassword } };
	},

	reject: async (event) => {
		const staffUser = requirePlatformStaff(event, 'admin:manage_companies');
		const submission = await parseFormSubmission(event.request, z.object({ requestId: uuidField }));
		if (submission.ok) await rejectAccountRequest(staffUser, submission.data.requestId, event.locals.auditContext);
		return { rejected: true };
	}
};
