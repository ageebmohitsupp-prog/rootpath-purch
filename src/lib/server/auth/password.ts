import { hash, verify } from '@node-rs/argon2';

/**
 * Argon2id with OWASP-recommended parameters (19 MiB memory, 2 iterations).
 * Argon2 is memory-hard, which makes offline brute-force attacks expensive.
 */
const ARGON2_OPTIONS = {
	memoryCost: 19_456,
	timeCost: 2,
	outputLen: 32,
	parallelism: 1
} as const;

export const MINIMUM_PASSWORD_LENGTH = 10;

export function hashPassword(plainPassword: string): Promise<string> {
	return hash(plainPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(passwordHash: string, plainPassword: string): Promise<boolean> {
	try {
		return await verify(passwordHash, plainPassword);
	} catch {
		return false;
	}
}

/**
 * A valid hash of a random value, used to spend the same time verifying a
 * password for an unknown email, so response timing does not reveal which
 * emails are registered.
 */
let decoyPasswordHash: Promise<string> | undefined;
export function getDecoyPasswordHash(): Promise<string> {
	decoyPasswordHash ??= hashPassword(crypto.randomUUID());
	return decoyPasswordHash;
}

/** Generates a readable one-time password for newly created company users. */
export function generateTemporaryPassword(): string {
	const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
	const randomBytes = crypto.getRandomValues(new Uint8Array(14));
	return Array.from(randomBytes, (byte) => alphabet[byte % alphabet.length]).join('');
}
