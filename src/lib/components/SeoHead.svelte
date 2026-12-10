<!--
	Per-page SEO tags: title, description, canonical URL, Open Graph / social
	preview, and optional JSON-LD structured data for Google.
-->
<script lang="ts">
	import { page } from '$app/state';

	interface Props {
		title: string;
		description: string;
		/** Leave empty for the current path. */
		canonicalPath?: string;
		openGraphType?: 'website' | 'article';
		structuredData?: Record<string, unknown> | Record<string, unknown>[];
	}

	let { title, description, canonicalPath, openGraphType = 'website', structuredData }: Props = $props();

	const SITE_NAME = 'Rootpath';
	const SOCIAL_IMAGE_PATH = '/brand/icon-512.png';

	const canonicalUrl = $derived(new URL(canonicalPath ?? page.url.pathname, page.url.origin).href);
	const socialImageUrl = $derived(new URL(SOCIAL_IMAGE_PATH, page.url.origin).href);

	/** Escape every "<" so the JSON can never close its own script tag early. */
	const structuredDataTag = $derived(
		structuredData
			? `<script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</` + 'script>'
			: ''
	);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonicalUrl} />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:locale" content="ar_SA" />
	<meta property="og:type" content={openGraphType} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:image" content={socialImageUrl} />
	<meta name="twitter:card" content="summary" />
	{#if structuredDataTag}
		<!-- Safe: JSON built on the server with every "<" escaped. -->
		{@html structuredDataTag}
	{/if}
</svelte:head>
