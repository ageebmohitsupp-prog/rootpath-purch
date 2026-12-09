/**
 * Sign-in with layered brute-force protection:
 *   • per-IP rate limit (in memory, see rateLimiter.ts)
 *   • per-account lockout stored in the database: 5 wrong passwords lock the
 *     account for 15 minutes
 *   • identical error message and similar timing for "no such email" and
 *     "wrong password", so attackers cannot discover registered emails.
 */
import { eq, sql } from 'drizzle-orm';
import { database } from '../db/client';
import { companies, users } from '../db/schema';
import { getDecoyPasswordHash, hashPassword, verifyPassword } from '../auth/password';
import { createSession, invalidateAllSessionsForUser } from '../auth/session';
import { recordAuditEvent, type AuditContext } from '../security/auditLog';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

export type SignInResult =
	| { ok: true; userId: string; sessionToken: string; sessionExpiresAt: Date; role: (typeof users.$inferSelect)['role'] }
	| { ok: false; reason: 'invalid_credentials' | 'account_locked' | 'account_disabled' };

export async function signInWithPassword(email: string, password: string, auditContext: AuditContext): Promise<SignInResult> {
	const [user] = await database
		.select({ user: users, companyStatus: companies.status })
		.from(users)
		.leftJoin(companies, eq(companies.id, users.companyId))
		.where(eq(users.email, email));

	if (!user) {
		await verifyPassword(await getDecoyPasswordHash(), password);
		await recordAuditEvent(auditContext, { action: 'auth.login_failed', entityType: 'user', details: { reason: 'unknown_email' } });
		return { ok: false, reason: 'invalid_credentials' };
	}

	const account = user.user;
	if (account.lockedUntil && account.lockedUntil > new Date()) {
		return { ok: false, reason: 'account_locked' };
	}

	const isPasswordCorrect = await verifyPassword(account.passwordHash, password);
	if (!isPasswordCorrect) {
		const failedAttempts = account.failedLoginAttempts + 1;
		const shouldLock = failedAttempts >= MAX_FAILED_ATTEMPTS;
		await database
			.update(users)
			.set({
				failedLoginAttempts: shouldLock ? 0 : failedAttempts,
				lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : account.lockedUntil
			})
			.where(eq(users.id, account.id));
		await recordAuditEvent(auditContext, {
			action: shouldLock ? 'auth.account_locked' : 'auth.login_failed',
			entityType: 'user',
			entityId: account.id,
			companyId: account.companyId,
			details: { failedAttempts }
		});
		return { ok: false, reason: shouldLock ? 'account_locked' : 'invalid_credentials' };
	}

	if (!account.isActive || user.companyStatus === 'suspended') {
		return { ok: false, reason: 'account_disabled' };
	}

	await database
		.update(users)
		.set({ failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: sql`now()` })
		.where(eq(users.id, account.id));

	const session = await createSession(account.id, auditContext);
	await recordAuditEvent(
		{ ...auditContext, actor: { id: account.id, role: account.role } },
		{ action: 'auth.login_succeeded', entityType: 'user', entityId: account.id, companyId: account.companyId }
	);
	return { ok: true, userId: account.id, sessionToken: session.token, sessionExpiresAt: session.expiresAt, role: account.role };
}

export type ChangePasswordResult = { ok: true } | { ok: false; reason: 'wrong_current_password' };

export async function changePassword(
	userId: string,
	currentPassword: string,
	newPassword: string,
	auditContext: AuditContext
): Promise<ChangePasswordResult> {
	const [account] = await database.select().from(users).where(eq(users.id, userId));
	if (!account || !(await verifyPassword(account.passwordHash, currentPassword))) {
		return { ok: false, reason: 'wrong_current_password' };
	}
	await database
		.update(users)
		.set({ passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() })
		.where(eq(users.id, userId));
	await invalidateAllSessionsForUser(userId);
	await recordAuditEvent(auditContext, { action: 'auth.password_changed', entityType: 'user', entityId: userId, companyId: account.companyId });
	return { ok: true };
}
