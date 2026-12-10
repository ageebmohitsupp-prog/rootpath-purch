/**
 * Runs on every request:
 *   1. resolves the client IP and the signed-in user from the session cookie,
 *   2. applies a global per-IP limit on form submissions,
 *   3. adds security headers to every response.
 *
 * CSRF: SvelteKit rejects cross-origin form POSTs (Origin header check), and
 * the session cookie is SameSite=Lax. CSP is configured in vite.config.ts.
 */
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { isProduction } from '#lib/server/config.ts';
import { deleteSessionCookie, SESSION_COOKIE_NAME, setSessionCookie, validateSessionToken } from '#lib/server/auth/session.ts';
import { consumeRateLimit, RATE_LIMIT_RULES } from '#lib/server/security/rateLimiter.ts';
import { databaseConnection } from '#lib/server/db/client.ts';

/** Graceful shutdown (adapter-node): finish in-flight queries before the process exits on deploy/restart. */
process.on('sveltekit:shutdown', async () => {
	await databaseConnection.end({ timeout: 5 });
});

const SECURITY_HEADERS: Record<string, string> = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(self)',
	'Cross-Origin-Opener-Policy': 'same-origin',
	'Cross-Origin-Resource-Policy': 'same-origin'
};

/** Private areas must never appear in search results, even if a link leaks. */
const NON_INDEXABLE_PATH_PREFIXES = ['/portal', '/admin', '/api', '/login', '/logout'];

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const handle: Handle = async ({ event, resolve }) => {
	const clientIpAddress = safeClientAddress(event);
	event.locals.clientIpAddress = clientIpAddress;
	event.locals.currentUser = null;
	event.locals.sessionToken = null;

	if (MUTATING_METHODS.has(event.request.method)) {
		const rateLimit = consumeRateLimit(RATE_LIMIT_RULES.formPostByIp, clientIpAddress ?? 'unknown');
		if (!rateLimit.isAllowed) {
			return new Response('طلبات كثيرة، حاول بعد قليل.', {
				status: 429,
				headers: { 'Retry-After': String(rateLimit.retryAfterSeconds), 'Content-Type': 'text/plain; charset=utf-8' }
			});
		}
	}

	const sessionToken = event.cookies.get(SESSION_COOKIE_NAME);
	if (sessionToken) {
		const validatedSession = /^[A-Za-z0-9_-]{43}$/.test(sessionToken) ? await validateSessionToken(sessionToken) : null;
		if (validatedSession) {
			event.locals.currentUser = validatedSession.user;
			event.locals.sessionToken = sessionToken;
			setSessionCookie(event.cookies, sessionToken, validatedSession.expiresAt);
		} else {
			deleteSessionCookie(event.cookies);
		}
	}

	event.locals.auditContext = {
		actor: event.locals.currentUser ? { id: event.locals.currentUser.id, role: event.locals.currentUser.role } : null,
		ipAddress: clientIpAddress,
		userAgent: event.request.headers.get('user-agent')
	};

	const response = await resolve(event, {
		preload: ({ type }) => type === 'js' || type === 'css' || type === 'font'
	});

	for (const [headerName, headerValue] of Object.entries(SECURITY_HEADERS)) {
		response.headers.set(headerName, headerValue);
	}
	if (NON_INDEXABLE_PATH_PREFIXES.some((prefix) => event.url.pathname.startsWith(prefix))) {
		response.headers.set('X-Robots-Tag', 'noindex, nofollow');
	}
	if (isProduction) {
		response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
	}
	// Signed-in pages contain private financial data: never cache them in shared caches.
	if (event.locals.currentUser && !response.headers.has('Cache-Control')) {
		response.headers.set('Cache-Control', 'private, no-store');
	}
	return response;
};

function safeClientAddress(event: Parameters<Handle>[0]['event']): string | null {
	try {
		return event.getClientAddress();
	} catch {
		return null;
	}
}

/**
 * Errors thrown with `error(...)` and framework errors (404 etc.) keep their own
 * message. Unexpected errors are logged on the server with a reference id; the
 * visitor sees only a generic message, never stack traces or internals.
 */
export const handleError: HandleServerError = ({ kind, error, event }) => {
	if (kind !== 'unknown') return;
	const referenceId = crypto.randomUUID().slice(0, 8);
	console.error(`[error ${referenceId}] ${event.request.method} ${event.url.pathname}`, error);
	return { message: 'حدث خطأ غير متوقع. حاول مرة أخرى.', referenceId };
};
