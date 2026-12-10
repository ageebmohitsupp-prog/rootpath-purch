import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { listCategoriesWithCounts, listFeaturedProductsForPublicPage } from '#lib/server/services/catalogService.ts';
import { EXPECTED_VOLUME_LABELS_AR, submitAccountRequest } from '#lib/server/services/accountRequestService.ts';
import { commercialRegistrationField, emailField, parseFormSubmission, requiredText, saudiMobileField } from '#lib/server/validation.ts';
import { consumeRateLimit, RATE_LIMIT_RULES } from '#lib/server/security/rateLimiter.ts';
import type { Actions, PageServerLoad } from './$types';

/** Organization + WebSite JSON-LD so search engines show the brand correctly. */
function buildHomepageStructuredData(siteOrigin: string) {
	return [
		{
			'@context': 'https://schema.org',
			'@type': 'Organization',
			name: 'Rootpath',
			url: siteOrigin,
			logo: `${siteOrigin}/brand/icon-512.png`,
			description: 'منصة مشتريات الشركات في السعودية: أسعار تعاقدية، حد ائتماني، وفواتير ضريبية إلكترونية.',
			areaServed: 'SA'
		},
		{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Rootpath', url: siteOrigin, inLanguage: 'ar-SA' }
	];
}

export const load: PageServerLoad = async ({ setHeaders, url }) => {
	const [categories, featuredProducts] = await Promise.all([listCategoriesWithCounts(), listFeaturedProductsForPublicPage(8)]);
	// Public, identical for every visitor: let browsers/CDN cache it briefly.
	setHeaders({ 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' });
	return {
		categories,
		featuredProducts,
		structuredData: buildHomepageStructuredData(url.origin),
		expectedVolumeOptions: Object.entries(EXPECTED_VOLUME_LABELS_AR).map(([value, label]) => ({ value, label }))
	};
};

const accountRequestSchema = z.object({
	companyName: requiredText(160, 'اكتبوا اسم المنشأة'),
	commercialRegistrationNumber: commercialRegistrationField,
	contactName: requiredText(120, 'اكتبوا اسم المسؤول'),
	phone: saudiMobileField,
	email: emailField,
	expectedMonthlyVolume: z.enum(['under_20k', '20k_50k', '50k_150k', 'over_150k'], { message: 'اختاروا حجم المشتريات' }),
	/** Honeypot: hidden from people, bots tend to fill it. */
	website: z.string().max(0).optional()
});

export const actions: Actions = {
	requestAccount: async ({ request, locals }) => {
		const rateLimit = consumeRateLimit(RATE_LIMIT_RULES.accountRequestByIp, locals.clientIpAddress ?? 'unknown');
		if (!rateLimit.isAllowed) {
			return fail(429, { formError: 'أرسلتم طلبات كثيرة. حاولوا مرة أخرى بعد ساعة.' });
		}

		const submission = await parseFormSubmission(request, accountRequestSchema);
		if (!submission.ok) {
			const isBot = Boolean(submission.submittedValues.website);
			if (isBot) return { requestSubmitted: true };
			return fail(400, { fieldErrors: submission.fieldErrors, submittedValues: submission.submittedValues });
		}

		const { website: _honeypot, ...accountRequest } = submission.data;
		await submitAccountRequest(accountRequest, locals.auditContext);
		return { requestSubmitted: true };
	}
};
