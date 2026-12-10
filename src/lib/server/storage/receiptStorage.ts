/**
 * Storage for bank-transfer receipts.
 *
 *  • Files are saved OUTSIDE the public web root with random names, so they can
 *    only be downloaded through an authorised route.
 *  • The real file type is detected from its first bytes ("magic numbers"),
 *    not from the name or the browser-supplied type, which are easy to fake.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { appConfig } from '../config';
import { generateSecureToken } from '../security/hashing';

export const MAX_RECEIPT_SIZE_BYTES = 10 * 1024 * 1024;

type AllowedReceiptType = { mimeType: string; extension: string; signature: number[] };

const ALLOWED_RECEIPT_TYPES: AllowedReceiptType[] = [
	{ mimeType: 'application/pdf', extension: 'pdf', signature: [0x25, 0x50, 0x44, 0x46, 0x2d] },
	{ mimeType: 'image/png', extension: 'png', signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
	{ mimeType: 'image/jpeg', extension: 'jpg', signature: [0xff, 0xd8, 0xff] }
];

function detectReceiptType(fileBytes: Uint8Array): AllowedReceiptType | null {
	const isWebp =
		fileBytes.length > 12 &&
		Buffer.from(fileBytes.subarray(0, 4)).toString('ascii') === 'RIFF' &&
		Buffer.from(fileBytes.subarray(8, 12)).toString('ascii') === 'WEBP';
	if (isWebp) return { mimeType: 'image/webp', extension: 'webp', signature: [] };

	return (
		ALLOWED_RECEIPT_TYPES.find((type) => type.signature.every((expectedByte, index) => fileBytes[index] === expectedByte)) ?? null
	);
}

export type StoreReceiptResult =
	| { ok: true; storageKey: string; mimeType: string; originalFileName: string }
	| { ok: false; reason: 'missing' | 'too_large' | 'unsupported_type' };

export async function storeReceiptFile(uploadedFile: File | null): Promise<StoreReceiptResult> {
	if (!uploadedFile || uploadedFile.size === 0) return { ok: false, reason: 'missing' };
	if (uploadedFile.size > MAX_RECEIPT_SIZE_BYTES) return { ok: false, reason: 'too_large' };

	const fileBytes = new Uint8Array(await uploadedFile.arrayBuffer());
	const detectedType = detectReceiptType(fileBytes);
	if (!detectedType) return { ok: false, reason: 'unsupported_type' };

	const now = new Date();
	const monthFolder = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
	const storageKey = `${monthFolder}/${generateSecureToken(24)}.${detectedType.extension}`;

	const absoluteFolder = path.resolve(appConfig.UPLOAD_DIRECTORY, monthFolder);
	await mkdir(absoluteFolder, { recursive: true, mode: 0o750 });
	await writeFile(path.resolve(appConfig.UPLOAD_DIRECTORY, storageKey), fileBytes, { mode: 0o640, flag: 'wx' });

	const safeOriginalName = uploadedFile.name.replace(/[^\p{L}\p{N}._ -]/gu, '_').slice(0, 120) || 'receipt';
	return { ok: true, storageKey, mimeType: detectedType.mimeType, originalFileName: safeOriginalName };
}

/** Reads a stored receipt. The key format is re-validated to block path traversal. */
export async function readReceiptFile(storageKey: string): Promise<Buffer> {
	if (!/^\d{4}-\d{2}\/[A-Za-z0-9_-]{32}\.(pdf|png|jpg|webp)$/.test(storageKey)) {
		throw new Error('Invalid receipt storage key');
	}
	const uploadRoot = path.resolve(appConfig.UPLOAD_DIRECTORY);
	const absolutePath = path.resolve(uploadRoot, storageKey);
	if (!absolutePath.startsWith(uploadRoot + path.sep)) throw new Error('Invalid receipt path');
	return readFile(absolutePath);
}
