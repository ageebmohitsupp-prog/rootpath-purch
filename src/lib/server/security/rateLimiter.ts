/**
 * Fixed-window rate limiter kept in process memory.
 *
 * It protects login, account requests, uploads and payments from brute force
 * and abuse. Per-account login lockout is ALSO enforced in the database
 * (see `authService.ts`), so protection survives restarts and works across
 * multiple server instances. Put the app behind a reverse proxy / CDN with its
 * own rate limiting for volumetric (DDoS) protection.
 */

interface RateLimitWindow {
	requestCount: number;
	windowStartedAt: number;
}

export interface RateLimitRule {
	name: string;
	maxRequests: number;
	windowMs: number;
}

export interface RateLimitResult {
	isAllowed: boolean;
	retryAfterSeconds: number;
}

const MAX_TRACKED_KEYS = 50_000;
const windowsByKey = new Map<string, RateLimitWindow>();

export const RATE_LIMIT_RULES = {
	loginByIp: { name: 'login-ip', maxRequests: 20, windowMs: 15 * 60 * 1000 },
	accountRequestByIp: { name: 'account-request-ip', maxRequests: 5, windowMs: 60 * 60 * 1000 },
	receiptUploadByUser: { name: 'receipt-upload-user', maxRequests: 20, windowMs: 60 * 60 * 1000 },
	paymentStartByUser: { name: 'payment-start-user', maxRequests: 30, windowMs: 60 * 60 * 1000 },
	formPostByIp: { name: 'form-post-ip', maxRequests: 300, windowMs: 5 * 60 * 1000 }
} satisfies Record<string, RateLimitRule>;

export function consumeRateLimit(rule: RateLimitRule, subjectKey: string, now = Date.now()): RateLimitResult {
	const storageKey = `${rule.name}:${subjectKey}`;
	const existingWindow = windowsByKey.get(storageKey);

	if (!existingWindow || now - existingWindow.windowStartedAt >= rule.windowMs) {
		if (windowsByKey.size >= MAX_TRACKED_KEYS) evictExpiredWindows(now);
		windowsByKey.set(storageKey, { requestCount: 1, windowStartedAt: now });
		return { isAllowed: true, retryAfterSeconds: 0 };
	}

	existingWindow.requestCount += 1;
	if (existingWindow.requestCount > rule.maxRequests) {
		const retryAfterMs = existingWindow.windowStartedAt + rule.windowMs - now;
		return { isAllowed: false, retryAfterSeconds: Math.ceil(retryAfterMs / 1000) };
	}
	return { isAllowed: true, retryAfterSeconds: 0 };
}

function evictExpiredWindows(now: number): void {
	const longestWindowMs = Math.max(...Object.values(RATE_LIMIT_RULES).map((rule) => rule.windowMs));
	for (const [storageKey, window] of windowsByKey) {
		if (now - window.windowStartedAt >= longestWindowMs) windowsByKey.delete(storageKey);
	}
	// Still full (under attack): drop the oldest half rather than grow without bound.
	if (windowsByKey.size >= MAX_TRACKED_KEYS) {
		const keysToDrop = [...windowsByKey.keys()].slice(0, Math.floor(MAX_TRACKED_KEYS / 2));
		for (const storageKey of keysToDrop) windowsByKey.delete(storageKey);
	}
}

export function resetRateLimitsForTests(): void {
	windowsByKey.clear();
}
