/** XML sitemap of the public pages, so search engines find every page. */
import type { RequestHandler } from './$types';

const PUBLIC_PAGES = [
	{ path: '/', changeFrequency: 'weekly', priority: '1.0' },
	{ path: '/about', changeFrequency: 'monthly', priority: '0.8' },
	{ path: '/privacy', changeFrequency: 'yearly', priority: '0.3' },
	{ path: '/terms', changeFrequency: 'yearly', priority: '0.3' }
] as const;

export const GET: RequestHandler = ({ url }) => {
	const urlEntries = PUBLIC_PAGES.map(
		(publicPage) =>
			`<url><loc>${url.origin}${publicPage.path}</loc><changefreq>${publicPage.changeFrequency}</changefreq><priority>${publicPage.priority}</priority></url>`
	).join('');
	const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlEntries}</urlset>`;
	return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
