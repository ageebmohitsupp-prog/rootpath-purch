/**
 * Authorization guards used at the top of every protected load function and
 * form action. They throw SvelteKit redirects/errors, so the code after a
 * guard can assume the user is allowed to continue.
 */
import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { roleHasPermission, isCompanyRole, isPlatformRole, type Permission } from '../../shared/roles';
import type { AuthenticatedUser } from './session';

export interface CompanyUser extends AuthenticatedUser {
	companyId: string;
	companyName: string;
}

export function requireSignedInUser(event: Pick<RequestEvent, 'locals' | 'url'>): AuthenticatedUser {
	const currentUser = event.locals.currentUser;
	if (!currentUser) {
		const returnTo = event.url.pathname + event.url.search;
		redirect(303, `/login?returnTo=${encodeURIComponent(returnTo)}`);
	}
	return currentUser;
}

export function requireCompanyUser(event: Pick<RequestEvent, 'locals' | 'url'>, permission?: Permission): CompanyUser {
	const currentUser = requireSignedInUser(event);
	if (!isCompanyRole(currentUser.role) || !currentUser.companyId || !currentUser.companyName) {
		error(403, { message: 'هذه الصفحة مخصصة لحسابات الشركات.' });
	}
	if (permission && !roleHasPermission(currentUser.role, permission)) {
		error(403, { message: 'ليس لديك صلاحية لتنفيذ هذا الإجراء.' });
	}
	return currentUser as CompanyUser;
}

export function requirePlatformStaff(event: Pick<RequestEvent, 'locals' | 'url'>, permission: Permission = 'admin:access'): AuthenticatedUser {
	const currentUser = requireSignedInUser(event);
	if (!isPlatformRole(currentUser.role) || !roleHasPermission(currentUser.role, permission)) {
		error(403, { message: 'ليس لديك صلاحية لتنفيذ هذا الإجراء.' });
	}
	return currentUser;
}

export function homePathForUser(user: AuthenticatedUser): string {
	return isPlatformRole(user.role) ? '/admin' : '/portal';
}

/** Only allow redirects to local paths, to prevent open-redirect attacks. */
export function sanitizeReturnPath(candidatePath: string | null | undefined, fallbackPath: string): string {
	if (!candidatePath) return fallbackPath;
	const isLocalPath = candidatePath.startsWith('/') && !candidatePath.startsWith('//') && !candidatePath.startsWith('/\\');
	return isLocalPath ? candidatePath : fallbackPath;
}
