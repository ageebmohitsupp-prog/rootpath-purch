/** robots.txt: public pages are crawlable; the portal, admin and APIs are not. */
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const body = [
		'User-agent: *',
		'Allow: /',
		'Disallow: /portal',
		'Disallow: /admin',
		'Disallow: /api',
		'Disallow: /login',
		'Disallow: /logout',
		'',
		`Sitemap: ${url.origin}/sitemap.xml`,
		''
	].join('\n');
	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
