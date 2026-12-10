/**
 * Public product photos. Names contain a random key that changes on every new
 * upload, so the files can be cached for a year without going stale.
 */
import { error } from '@sveltejs/kit';
import { readProductImage } from '#lib/server/storage/productImageStorage.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const imageBytes = await readProductImage(params.fileName);
	if (!imageBytes) error(404, 'الصورة غير موجودة');
	return new Response(new Uint8Array(imageBytes), {
		headers: {
			'Content-Type': 'image/webp',
			'Content-Length': String(imageBytes.length),
			'Cache-Control': 'public, max-age=31536000, immutable',
			'X-Content-Type-Options': 'nosniff'
		}
	});
};
