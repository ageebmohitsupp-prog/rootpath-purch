/**
 * Product photos uploaded from the admin panel.
 *
 *  • The real file type is checked from its first bytes (JPEG, PNG or WebP only).
 *  • Every upload is decoded and re-encoded by `sharp`: that strips EXIF/GPS
 *    metadata and any hidden payload, fixes rotation, and compresses to WebP in
 *    two sizes, so the storefront stays light (~20–60 KB per photo).
 *  • Files get random names and live outside the web root; they are served by
 *    `/media/products/[fileName]` with a strict name check.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { appConfig } from '../config';
import { generateSecureToken } from '../security/hashing';
import { PRODUCT_IMAGE_WIDTHS, type ProductImageWidth } from '../../shared/productImages';

export { PRODUCT_IMAGE_WIDTHS, productImageUrl } from '../../shared/productImages';

export const MAX_PRODUCT_IMAGE_SIZE_BYTES = 8 * 1024 * 1024;
/** Refuse "decompression bombs": images larger than ~40 megapixels. */
const MAX_INPUT_PIXELS = 40_000_000;

const PRODUCT_IMAGE_FOLDER = 'products';
const IMAGE_KEY_PATTERN = /^[A-Za-z0-9_-]{32}$/;
const SERVED_FILE_NAME_PATTERN = /^([A-Za-z0-9_-]{32})-(400|800)\.webp$/;

function isSupportedImage(fileBytes: Uint8Array): boolean {
	const isJpeg = fileBytes[0] === 0xff && fileBytes[1] === 0xd8 && fileBytes[2] === 0xff;
	const isPng = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => fileBytes[index] === byte);
	const isWebp =
		fileBytes.length > 12 &&
		Buffer.from(fileBytes.subarray(0, 4)).toString('ascii') === 'RIFF' &&
		Buffer.from(fileBytes.subarray(8, 12)).toString('ascii') === 'WEBP';
	return isJpeg || isPng || isWebp;
}

function productImageFolder(): string {
	return path.resolve(appConfig.UPLOAD_DIRECTORY, PRODUCT_IMAGE_FOLDER);
}

function productImagePath(imageKey: string, width: ProductImageWidth): string {
	return path.join(productImageFolder(), `${imageKey}-${width}.webp`);
}

export type StoreProductImageResult = { ok: true; imageKey: string } | { ok: false; reason: 'too_large' | 'unsupported_type' | 'unreadable' };

export async function storeProductImage(uploadedFile: File): Promise<StoreProductImageResult> {
	if (uploadedFile.size > MAX_PRODUCT_IMAGE_SIZE_BYTES) return { ok: false, reason: 'too_large' };
	const fileBytes = new Uint8Array(await uploadedFile.arrayBuffer());
	if (!isSupportedImage(fileBytes)) return { ok: false, reason: 'unsupported_type' };

	const imageKey = generateSecureToken(24);
	try {
		const source = sharp(fileBytes, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' }).rotate();
		const [smallImage, largeImage] = await Promise.all(
			[PRODUCT_IMAGE_WIDTHS.small, PRODUCT_IMAGE_WIDTHS.large].map((width) =>
				source
					.clone()
					.resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
					.webp({ quality: 80, effort: 4 })
					.toBuffer()
			)
		);
		await mkdir(productImageFolder(), { recursive: true, mode: 0o750 });
		await writeFile(productImagePath(imageKey, PRODUCT_IMAGE_WIDTHS.small), smallImage, { mode: 0o640, flag: 'wx' });
		await writeFile(productImagePath(imageKey, PRODUCT_IMAGE_WIDTHS.large), largeImage, { mode: 0o640, flag: 'wx' });
	} catch {
		await deleteProductImage(imageKey);
		return { ok: false, reason: 'unreadable' };
	}
	return { ok: true, imageKey };
}

/** Best-effort removal of both sizes (used when a photo is replaced or removed). */
export async function deleteProductImage(imageKey: string): Promise<void> {
	if (!IMAGE_KEY_PATTERN.test(imageKey)) return;
	await Promise.all(Object.values(PRODUCT_IMAGE_WIDTHS).map((width) => rm(productImagePath(imageKey, width), { force: true })));
}

/** Reads a served file by its public name; returns null for any name that is not ours. */
export async function readProductImage(fileName: string): Promise<Buffer | null> {
	const match = SERVED_FILE_NAME_PATTERN.exec(fileName);
	if (!match) return null;
	try {
		return await readFile(productImagePath(match[1], Number(match[2]) as ProductImageWidth));
	} catch {
		return null;
	}
}
