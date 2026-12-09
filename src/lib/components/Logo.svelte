<script lang="ts">
	interface Props {
		variant?: 'dark' | 'light';
		height?: number;
	}

	let { variant = 'dark', height = 32 }: Props = $props();
	const fileName = $derived(variant === 'light' ? 'rootpath-logo-light' : 'rootpath-logo');
</script>

<picture>
	<source srcset="/brand/{fileName}.webp" type="image/webp" />
	<img src="/brand/{fileName}.png" alt="Rootpath" style:height="{height}px" width={Math.round(height * 4.04)} {height} />
</picture>

<style>
	img {
		width: auto;
	}
</style>
