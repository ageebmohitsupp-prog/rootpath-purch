import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { requireSignedInUser } from '#lib/server/auth/guards.ts';
import { MINIMUM_PASSWORD_LENGTH } from '#lib/server/auth/password.ts';
import { deleteSessionCookie } from '#lib/server/auth/session.ts';
import { changePassword } from '#lib/server/services/authService.ts';
import { parseFormSubmission } from '#lib/server/validation.ts';
import type { Actions } from './$types';

const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, 'اكتبوا كلمة المرور الحالية').max(200),
		newPassword: z
			.string()
			.min(MINIMUM_PASSWORD_LENGTH, `كلمة المرور ${MINIMUM_PASSWORD_LENGTH} أحرف على الأقل`)
			.max(200)
			.regex(/[A-Za-z]/, 'يجب أن تحتوي على حرف إنجليزي')
			.regex(/\d/, 'يجب أن تحتوي على رقم'),
		confirmPassword: z.string()
	})
	.refine((values) => values.newPassword === values.confirmPassword, { message: 'كلمتا المرور غير متطابقتين', path: ['confirmPassword'] });

export const actions: Actions = {
	changePassword: async (event) => {
		const currentUser = requireSignedInUser(event);
		const submission = await parseFormSubmission(event.request, changePasswordSchema);
		if (!submission.ok) return fail(400, { fieldErrors: submission.fieldErrors });

		const result = await changePassword(currentUser.id, submission.data.currentPassword, submission.data.newPassword, event.locals.auditContext);
		if (!result.ok) return fail(400, { fieldErrors: { currentPassword: 'كلمة المرور الحالية غير صحيحة' } });

		// All sessions were revoked: sign in again with the new password.
		deleteSessionCookie(event.cookies);
		redirect(303, '/login');
	}
};
