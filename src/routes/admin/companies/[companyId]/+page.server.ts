import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { createUser, getCompanyForAdmin, resetUserPassword, setUserActive, updateCompanyTerms } from '#lib/server/services/companyAdminService.ts';
import { getAccountStatement } from '#lib/server/services/statementService.ts';
import { emailField, optionalRiyalAmountField, parseFormSubmission, requiredText, riyalAmountField, saudiMobileField, uuidField, vatNumberField } from '#lib/server/validation.ts';
import { COMPANY_ROLES } from '#lib/shared/roles.ts';
import type { Actions, PageServerLoad } from './$types';

function readCompanyId(rawCompanyId: string): string {
	const parsed = uuidField.safeParse(rawCompanyId);
	if (!parsed.success) error(404, { message: 'الشركة غير موجودة' });
	return parsed.data;
}

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:manage_companies');
	const companyId = readCompanyId(event.params.companyId);
	const companyDetails = await getCompanyForAdmin(companyId);
	if (!companyDetails) error(404, { message: 'الشركة غير موجودة' });

	const ninetyDaysAgo = new Date(Date.now() - 90 * 86_400_000);
	const statement = await getAccountStatement(companyId, ninetyDaysAgo, new Date(Date.now() + 86_400_000));
	return { ...companyDetails, statement, companyRoles: COMPANY_ROLES };
};

const termsSchema = z.object({
	legalName: requiredText(160),
	vatNumber: z.union([z.literal('').transform(() => null), vatNumberField]),
	city: requiredText(80),
	addressLine: requiredText(200),
	creditLimit: riyalAmountField,
	paymentTermDays: z.coerce.number().int().min(0).max(180),
	approvalThreshold: optionalRiyalAmountField,
	status: z.enum(['active', 'suspended'])
});

const newUserSchema = z.object({
	fullName: requiredText(120),
	email: emailField,
	phone: z.union([z.literal('').transform(() => null), saudiMobileField]),
	role: z.enum(['company_buyer', 'company_finance', 'company_admin'])
});

export const actions: Actions = {
	updateTerms: async (event) => {
		requirePlatformStaff(event, 'admin:manage_credit_limits');
		const companyId = readCompanyId(event.params.companyId);
		const submission = await parseFormSubmission(event.request, termsSchema);
		if (!submission.ok) return fail(400, { termsErrors: submission.fieldErrors });

		const { creditLimit, approvalThreshold, ...terms } = submission.data;
		await updateCompanyTerms(companyId, { ...terms, creditLimitHalalas: creditLimit, approvalThresholdHalalas: approvalThreshold }, event.locals.auditContext);
		return { termsSaved: true };
	},

	addUser: async (event) => {
		requirePlatformStaff(event, 'admin:manage_companies');
		const companyId = readCompanyId(event.params.companyId);
		const submission = await parseFormSubmission(event.request, newUserSchema);
		if (!submission.ok) return fail(400, { userErrors: submission.fieldErrors });

		const result = await createUser({ ...submission.data, companyId }, event.locals.auditContext);
		if (!result.ok) return fail(400, { userErrors: { email: 'البريد مستخدم لحساب آخر' } });
		return { createdCredentials: { email: submission.data.email, temporaryPassword: result.temporaryPassword } };
	},

	resetPassword: async (event) => {
		requirePlatformStaff(event, 'admin:manage_companies');
		const submission = await parseFormSubmission(event.request, z.object({ userId: uuidField, email: emailField }));
		if (!submission.ok) return fail(400, {});
		const temporaryPassword = await resetUserPassword(submission.data.userId, event.locals.auditContext);
		if (!temporaryPassword) return fail(404, {});
		return { createdCredentials: { email: submission.data.email, temporaryPassword } };
	},

	setUserActive: async (event) => {
		requirePlatformStaff(event, 'admin:manage_companies');
		const submission = await parseFormSubmission(event.request, z.object({ userId: uuidField, isActive: z.enum(['true', 'false']) }));
		if (!submission.ok) return fail(400, {});
		await setUserActive(submission.data.userId, submission.data.isActive === 'true', event.locals.auditContext);
		return { userUpdated: true };
	}
};
