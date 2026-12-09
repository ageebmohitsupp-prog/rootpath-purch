import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export function sha256Hex(value: string | Buffer): string {
	return createHash('sha256').update(value).digest('hex');
}

export function sha256Base64(value: string | Buffer): string {
	return createHash('sha256').update(value).digest('base64');
}

export function generateSecureToken(byteLength = 32): string {
	return randomBytes(byteLength).toString('base64url');
}

/** Constant-time string comparison, for secrets such as webhook tokens. */
export function safeEqual(first: string, second: string): boolean {
	const firstBuffer = Buffer.from(first);
	const secondBuffer = Buffer.from(second);
	return firstBuffer.length === secondBuffer.length && timingSafeEqual(firstBuffer, secondBuffer);
}
