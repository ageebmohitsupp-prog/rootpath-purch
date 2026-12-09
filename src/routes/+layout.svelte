<script lang="ts">
	import '../app.css';
	import { FONT_FACE_CSS, PRELOADED_FONT_URLS } from '#lib/fonts.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	{#each PRELOADED_FONT_URLS as fontUrl (fontUrl)}
		<link rel="preload" href={fontUrl} as="font" type="font/woff2" crossorigin="anonymous" />
	{/each}
	{@html `<style>${FONT_FACE_CSS}</style>`}
</svelte:head>

{@render children()}
