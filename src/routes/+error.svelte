<script lang="ts">
	import { page } from '$app/state';
	import Logo from '#lib/components/Logo.svelte';
</script>

<svelte:head><title>{page.status} — Rootpath</title></svelte:head>

<main class="error-page">
	<a href="/" aria-label="Rootpath"><Logo height={34} /></a>
	<strong class="number error-status">{page.status}</strong>
	<h1>{page.error?.message ?? 'حدث خطأ'}</h1>
	{#if page.error?.referenceId}<p class="muted small">رقم مرجعي للدعم: <span class="number">{page.error.referenceId}</span></p>{/if}
	<div class="row">
		<a class="button button-primary" href="/">الصفحة الرئيسية</a>
		<a class="button button-secondary" href="/login">تسجيل الدخول</a>
	</div>
</main>

<style>
	.error-page {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		padding: 24px;
		text-align: center;
	}
	.error-status {
		font-size: 88px;
		font-weight: 800;
		line-height: 1;
		color: var(--color-forest-700);
		opacity: 0.25;
	}
	h1 {
		font-size: 24px;
	}
</style>
