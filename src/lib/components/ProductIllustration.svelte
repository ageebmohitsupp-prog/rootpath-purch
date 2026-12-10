<script lang="ts">
	import { getCategoryTheme } from '#lib/shared/categoryThemes.ts';
	import { productImageUrl } from '#lib/shared/productImages.ts';

	interface Props {
		categorySlug: string;
		/** Uploaded photo; when missing, the category illustration is drawn instead. */
		imageKey?: string | null;
		/** Alt text for the photo (product name). */
		imageAlt?: string;
		/** Height of the coloured tile in pixels. */
		height?: number;
	}

	let { categorySlug, imageKey = null, imageAlt = '', height = 150 }: Props = $props();
	const theme = $derived(getCategoryTheme(categorySlug));
</script>

<div class="tile" style:background={theme.background} style:color={theme.ink} style:height="{height}px">
	{#if imageKey}
		<img class="photo" src={productImageUrl(imageKey)} alt={imageAlt} loading="lazy" decoding="async" width="400" height="400" />
	{:else}
	<div class="art">
		{#if categorySlug === 'office'}
			<svg width="104" height="88" viewBox="0 0 96 80" fill="none" aria-hidden="true"><rect x="22" y="14" width="52" height="60" rx="4" fill="#fff" stroke="currentColor" stroke-opacity=".25" transform="rotate(-7 48 44)" /><rect x="22" y="10" width="52" height="60" rx="4" fill="#fff" stroke="currentColor" stroke-opacity=".4" /><path d="M32 26h32M32 34h32M32 42h20" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".55" /><rect x="32" y="52" width="14" height="8" rx="2" fill="currentColor" opacity=".25" /></svg>
		{:else if categorySlug === 'cleaning'}
			<svg width="88" height="96" viewBox="0 0 80 88" fill="none" aria-hidden="true"><path d="M28 34h26l4 10v36a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4V44z" fill="#fff" stroke="currentColor" stroke-opacity=".4" stroke-width="1.5" /><rect x="30" y="20" width="20" height="14" rx="3" fill="currentColor" opacity=".7" /><path d="M50 24h12l4 6H50z" fill="currentColor" opacity=".45" /><rect x="31" y="52" width="20" height="18" rx="3" fill="currentColor" opacity=".2" /><circle cx="68" cy="16" r="3" fill="currentColor" opacity=".3" /><circle cx="72" cy="26" r="2" fill="currentColor" opacity=".3" /></svg>
		{:else if categorySlug === 'hospitality'}
			<svg width="96" height="92" viewBox="0 0 88 84" fill="none" aria-hidden="true"><path d="M18 34h44v22a18 18 0 0 1-18 18h-8A18 18 0 0 1 18 56z" fill="#fff" stroke="currentColor" stroke-opacity=".4" stroke-width="1.5" /><path d="M62 40h6a8 8 0 0 1 0 16h-6" stroke="currentColor" stroke-opacity=".5" stroke-width="3" /><path d="M32 12c-4 5 4 8 0 14M42 10c-4 5 4 8 0 14M52 12c-4 5 4 8 0 14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity=".45" /><rect x="18" y="34" width="44" height="8" fill="currentColor" opacity=".2" /></svg>
		{:else if categorySlug === 'packaging'}
			<svg width="100" height="92" viewBox="0 0 96 86" fill="none" aria-hidden="true"><path d="M48 8l36 16v38L48 78 12 62V24z" fill="#fff" stroke="currentColor" stroke-opacity=".4" stroke-width="1.5" /><path d="M12 24l36 16 36-16M48 40v38" stroke="currentColor" stroke-opacity=".45" stroke-width="1.5" /><path d="M30 16l36 16v12" stroke="currentColor" stroke-width="5" opacity=".35" /></svg>
		{:else}
			<svg width="110" height="90" viewBox="0 0 100 82" fill="none" aria-hidden="true"><rect x="10" y="8" width="80" height="50" rx="5" fill="#fff" stroke="currentColor" stroke-opacity=".4" stroke-width="1.5" /><rect x="16" y="14" width="68" height="38" rx="2" fill="currentColor" opacity=".14" /><path d="M22 44l14-14 10 8 16-16 16 12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity=".6" /><path d="M44 58l-4 14h20l-4-14" fill="currentColor" opacity=".3" /><rect x="32" y="72" width="36" height="4" rx="2" fill="currentColor" opacity=".45" /></svg>
		{/if}
	</div>
	{/if}
</div>

<style>
	.tile {
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-medium);
		overflow: hidden;
	}
	.photo {
		width: 100%;
		height: 100%;
		object-fit: contain;
		padding: 8%;
		mix-blend-mode: multiply;
		transition: transform 0.5s var(--ease-out);
	}
	:global(.card-interactive:hover) .photo {
		transform: scale(1.04);
	}
	.art {
		transition: transform 0.5s var(--ease-out);
	}
	:global(.card-interactive:hover) .art {
		transform: scale(1.07) rotate(-2deg);
	}
	.tile :global(svg) {
		max-height: 70%;
	}
</style>
