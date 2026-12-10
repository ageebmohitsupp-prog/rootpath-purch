import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { setSessionCookie } from '#lib/server/auth/session.ts';
import { homePathForUser, sanitizeReturnPath } from '#lib/server/auth/guards.ts';
import { signInWithPassword } from '#lib/server/services/authService.ts';
import { consumeRateLimit, RATE_LIMIT_RULES } from '#lib/server/security/rateLimiter.ts';
import { emailField, parseFormSubmission } from '#lib/server/validation.ts';
import { isPlatformRole } from '#lib/shared/roles.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.currentUser) redirect(303, homePathForUser(locals.currentUser));
};

const signInSchema = z.object({
	email: emailField,
	password: z.string().min(1, 'اكتبوا كلمة المرور').max(200),
	returnTo: z.string().max(300).optional()
});

const SIGN_IN_ERROR_MESSAGES = {
	invalid_credentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
	account_locked: 'تم إيقاف الدخول مؤقتاً بعد عدة محاولات خاطئة. حاولوا بعد 15 دقيقة.',
	account_disabled: 'هذا الحساب موقوف. تواصلوا مع مدير حسابكم.'
} as const;

export const actions: Actions = {
	default: async ({ request, cookies, locals }) => {
		const rateLimit = consumeRateLimit(RATE_LIMIT_RULES.loginByIp, locals.clientIpAddress ?? 'unknown');
		if (!rateLimit.isAllowed) {
			return fail(429, { formError: 'محاولات كثيرة. حاولوا مرة أخرى بعد قليل.', email: '' });
		}

		const submission = await parseFormSubmission(request, signInSchema);
		if (!submission.ok) {
			return fail(400, { fieldErrors: submission.fieldErrors, email: submission.submittedValues.email ?? '' });
		}

		const signInResult = await signInWithPassword(submission.data.email, submission.data.password, locals.auditContext);
		if (!signInResult.ok) {
			return fail(400, { formError: SIGN_IN_ERROR_MESSAGES[signInResult.reason], email: submission.data.email });
		}

		setSessionCookie(cookies, signInResult.sessionToken, signInResult.sessionExpiresAt);
		const defaultHome = isPlatformRole(signInResult.role) ? '/admin' : '/portal';
		redirect(303, sanitizeReturnPath(submission.data.returnTo, defaultHome));
	}
};
