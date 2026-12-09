/**
 * Server-side sessions.
 *
 *  • The browser holds a random 256-bit token in an HttpOnly, Secure,
 *    SameSite=Lax cookie (JavaScript cannot read it → safe from XSS theft).
 *  • The database stores only the SHA-256 hash of that token, so a leaked
 *    database backup cannot be used to log in.
 *  • Sessions expire after 8 hours of inactivity (sliding) and after
 *    7 days at most (absolute), whichever comes first.
 */
import type { Cookies } from '@sveltejs/kit';
import { and, eq, gt, lt } from 'drizzle-orm';
import { isProduction } from '../config';
import { database } from '../db/client';
import { companies, sessions, users } from '../db/schema';
import { generateSecureToken, sha256Hex } from '../security/hashing';
import type { UserRole } from '../../shared/roles';

export const SESSION_COOKIE_NAME = isProduction ? '__Host-rootpath_session' : 'rootpath_session';

const IDLE_TIMEOUT_MS = 8 * 60 * 60 * 1000;
const ABSOLUTE_TIMEOUT_MS = 7 * 24 * 60 * 60 * 1000;
/** Only extend the session in the database at most once every 15 minutes. */
const RENEWAL_INTERVAL_MS = 15 * 60 * 1000;

export interface AuthenticatedUser {
	id: string;
	fullName: string;
	email: string;
	role: UserRole;
	companyId: string | null;
	companyName: string | null;
}

interface SessionClientInfo {
	ipAddress: string | null;
	userAgent: string | null;
}

export async function createSession(userId: string, clientInfo: SessionClientInfo): Promise<{ token: string; expiresAt: Date }> {
	const token = generateSecureToken(32);
	const now = Date.now();
	const expiresAt = new Date(now + IDLE_TIMEOUT_MS);

	await database.insert(sessions).values({
		tokenHash: sha256Hex(token),
		userId,
		expiresAt,
		absoluteExpiresAt: new Date(now + ABSOLUTE_TIMEOUT_MS),
		ipAddress: clientInfo.ipAddress,
		userAgent: clientInfo.userAgent?.slice(0, 300) ?? null
	});

	return { token, expiresAt };
}

export async function validateSessionToken(token: string): Promise<{ user: AuthenticatedUser; expiresAt: Date } | null> {
	const tokenHash = sha256Hex(token);
	const now = new Date();

	const [row] = await database
		.select({
			sessionExpiresAt: sessions.expiresAt,
			sessionAbsoluteExpiresAt: sessions.absoluteExpiresAt,
			userId: users.id,
			fullName: users.fullName,
			email: users.email,
			role: users.role,
			isActive: users.isActive,
			companyId: users.companyId,
			companyName: companies.legalName,
			companyStatus: companies.status
		})
		.from(sessions)
		.innerJoin(users, eq(users.id, sessions.userId))
		.leftJoin(companies, eq(companies.id, users.companyId))
		.where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now), gt(sessions.absoluteExpiresAt, now)))
		.limit(1);

	if (!row) return null;

	const isCompanySuspended = row.companyStatus === 'suspended';
	if (!row.isActive || isCompanySuspended) {
		await invalidateSession(token);
		return null;
	}

	let expiresAt = row.sessionExpiresAt;
	const shouldRenew = expiresAt.getTime() - now.getTime() < IDLE_TIMEOUT_MS - RENEWAL_INTERVAL_MS;
	if (shouldRenew) {
		const renewedExpiry = Math.min(now.getTime() + IDLE_TIMEOUT_MS, row.sessionAbsoluteExpiresAt.getTime());
		expiresAt = new Date(renewedExpiry);
		await database.update(sessions).set({ expiresAt }).where(eq(sessions.tokenHash, tokenHash));
	}

	return {
		user: {
			id: row.userId,
			fullName: row.fullName,
			email: row.email,
			role: row.role,
			companyId: row.companyId,
			companyName: row.companyName
		},
		expiresAt
	};
}

export async function invalidateSession(token: string): Promise<void> {
	await database.delete(sessions).where(eq(sessions.tokenHash, sha256Hex(token)));
}

/** Logs a user out everywhere, e.g. after a password change or deactivation. */
export async function invalidateAllSessionsForUser(userId: string): Promise<void> {
	await database.delete(sessions).where(eq(sessions.userId, userId));
}

export async function deleteExpiredSessions(): Promise<void> {
	await database.delete(sessions).where(lt(sessions.expiresAt, new Date()));
}

export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date): void {
	cookies.set(SESSION_COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		secure: isProduction,
		sameSite: 'lax',
		expires: expiresAt
	});
}

export function deleteSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE_NAME, { path: '/', httpOnly: true, secure: isProduction, sameSite: 'lax' });
}
