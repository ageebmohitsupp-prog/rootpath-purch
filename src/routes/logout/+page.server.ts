import { redirect } from '@sveltejs/kit';
import { deleteSessionCookie, invalidateSession } from '#lib/server/auth/session.ts';
import { recordAuditEvent } from '#lib/server/security/auditLog.ts';
import type { Actions, PageServerLoad } from './$types';

/** Logout is POST-only (a GET link could be triggered by another site). */
export const load: PageServerLoad = () => redirect(303, '/');

export const actions: Actions = {
	default: async ({ cookies, locals }) => {
		if (locals.sessionToken) {
			await invalidateSession(locals.sessionToken);
			if (locals.currentUser) {
				await recordAuditEvent(locals.auditContext, { action: 'auth.logout', entityType: 'user', entityId: locals.currentUser.id });
			}
		}
		deleteSessionCookie(cookies);
		redirect(303, '/login');
	}
};
