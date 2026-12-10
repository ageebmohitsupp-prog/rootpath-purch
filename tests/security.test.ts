import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { consumeRateLimit, resetRateLimitsForTests } from '../src/lib/server/security/rateLimiter';
import { sanitizeReturnPath } from '../src/lib/server/auth/guards';
import { cleanText, commercialRegistrationField, emailField, saudiMobileField, vatNumberField } from '../src/lib/server/validation';

describe('rate limiter', () => {
	const testRule = { name: 'test', maxRequests: 3, windowMs: 60_000 };
	beforeEach(() => resetRateLimitsForTests());

	it('blocks after the limit and reopens when the window ends', () => {
		const startTime = 1_000_000;
		for (let attempt = 0; attempt < 3; attempt++) {
			expect(consumeRateLimit(testRule, '1.2.3.4', startTime).isAllowed).toBe(true);
		}
		const blockedResult = consumeRateLimit(testRule, '1.2.3.4', startTime + 1000);
		expect(blockedResult.isAllowed).toBe(false);
		expect(blockedResult.retryAfterSeconds).toBe(59);
		expect(consumeRateLimit(testRule, '1.2.3.4', startTime + 60_000).isAllowed).toBe(true);
	});

	it('tracks each subject separately', () => {
		for (let attempt = 0; attempt < 4; attempt++) consumeRateLimit(testRule, 'attacker');
		expect(consumeRateLimit(testRule, 'someone-else').isAllowed).toBe(true);
	});
});

describe('return path sanitisation (open redirect protection)', () => {
	it('allows local paths only', () => {
		expect(sanitizeReturnPath('/portal/invoices', '/')).toBe('/portal/invoices');
		expect(sanitizeReturnPath('//evil.example', '/')).toBe('/');
		expect(sanitizeReturnPath('/\\evil.example', '/')).toBe('/');
		expect(sanitizeReturnPath('https://evil.example', '/')).toBe('/');
		expect(sanitizeReturnPath(null, '/portal')).toBe('/portal');
	});
});

describe('input validation', () => {
	it('normalises Saudi mobile numbers', () => {
		expect(saudiMobileField.parse('0551234567')).toBe('+966551234567');
		expect(saudiMobileField.parse('+966 55 123 4567')).toBe('+966551234567');
		expect(saudiMobileField.parse('٠٥٥١٢٣٤٥٦٧')).toBe('+966551234567');
		expect(saudiMobileField.safeParse('0451234567').success).toBe(false);
	});

	it('validates VAT and commercial registration numbers', () => {
		expect(vatNumberField.safeParse('310122393500003').success).toBe(true);
		expect(vatNumberField.safeParse('210122393500003').success).toBe(false);
		expect(commercialRegistrationField.safeParse('1010123456').success).toBe(true);
		expect(commercialRegistrationField.safeParse('10101').success).toBe(false);
	});

	it('lower-cases emails and rejects invalid ones', () => {
		expect(emailField.parse('  Buyer@Company.SA ')).toBe('buyer@company.sa');
		expect(emailField.safeParse('not-an-email').success).toBe(false);
	});

	it('strips control characters and enforces max length', () => {
		expect(cleanText(20).parse('  مرحبا\u0000\n  بك ')).toBe('مرحبا بك');
		expect(z.object({ note: cleanText(5) }).safeParse({ note: '123456' }).success).toBe(false);
	});
});

describe('product photo storage', async () => {
	const { readProductImage, storeProductImage } = await import('../src/lib/server/storage/productImageStorage');

	it('refuses any served file name that is not a generated key', async () => {
		expect(await readProductImage('../../.env')).toBeNull();
		expect(await readProductImage('..%2F.env-400.webp')).toBeNull();
		expect(await readProductImage(`${'a'.repeat(32)}-999.webp`)).toBeNull();
	});

	it('rejects files that are not real images before decoding them', async () => {
		const fakeImage = new File(['<?php echo "hi"; ?>'], 'photo.png', { type: 'image/png' });
		expect(await storeProductImage(fakeImage)).toEqual({ ok: false, reason: 'unsupported_type' });
	});
});
