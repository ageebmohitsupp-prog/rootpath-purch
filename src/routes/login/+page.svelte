<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let isSigningIn = $state(false);

	const returnTo = $derived(page.url.searchParams.get('returnTo') ?? '');
	const fieldErrors = $derived(form && 'fieldErrors' in form ? (form.fieldErrors ?? {}) : {});
</script>

<svelte:head>
	<title>تسجيل الدخول — Rootpath</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="login-page">
	<section class="login-panel">
		<a href="/" aria-label="Rootpath الصفحة الرئيسية"><Logo height={34} /></a>

		<div class="stack login-form-area animate-rise">
			<div>
				<h1>مرحباً بعودتكم</h1>
				<p class="muted">سجّلوا الدخول إلى حساب منشأتكم.</p>
			</div>

			<form
				method="POST"
				class="stack"
				novalidate
				use:enhance={() => {
					isSigningIn = true;
					return async ({ update }) => {
						await update();
						isSigningIn = false;
					};
				}}
			>
				{#if form && 'formError' in form && form.formError}
					<p class="alert alert-error" role="alert">{form.formError}</p>
				{/if}
				<input type="hidden" name="returnTo" value={returnTo} />

				<label class="field">
					<span class="field-label">البريد الإلكتروني</span>
					<input
						class="input input-ltr"
						type="email"
						name="email"
						autocomplete="username"
						value={form?.email ?? ''}
						aria-invalid={fieldErrors.email ? 'true' : undefined}
						required
					/>
					{#if fieldErrors.email}<span class="field-error">{fieldErrors.email}</span>{/if}
				</label>

				<label class="field">
					<span class="row-between"><span class="field-label">كلمة المرور</span><span class="field-hint">نسيتها؟ تواصلوا مع مدير حسابكم</span></span>
					<input
						class="input input-ltr"
						type="password"
						name="password"
						autocomplete="current-password"
						aria-invalid={fieldErrors.password ? 'true' : undefined}
						required
					/>
					{#if fieldErrors.password}<span class="field-error">{fieldErrors.password}</span>{/if}
				</label>

				<button class="button button-primary button-large button-block" disabled={isSigningIn}>
					{isSigningIn ? 'جارٍ الدخول…' : 'تسجيل الدخول'}
				</button>
			</form>

			<p class="muted small">ليس لديكم حساب؟ <a href="/#join">افتحوا حساب منشأة</a></p>
		</div>

		<p class="muted small login-footnote"><Icon name="shield" size={14} /> © {new Date().getFullYear()} Rootpath · اتصال مشفّر</p>
	</section>

	<aside class="login-showcase" aria-hidden="true">
		<div class="showcase-card">
			<img src="/brand/rootpath-mark.webp" alt="" class="showcase-watermark" width="160" height="156" />
			<div class="row-between"><span class="showcase-caption">خط الائتمان التجاري</span><span class="showcase-tier">GOLD</span></div>
			<span class="showcase-caption">المتاح للطلب</span>
			<strong class="number showcase-amount">52,307.50 <small>ر.س</small></strong>
			<span class="showcase-meter"><span></span></span>
		</div>
		<h2>اطلبوا اليوم، وادفعوا خلال 30 يوماً.</h2>
		<p>رصيدكم المتاح وفواتيركم وكشف حسابكم في مكان واحد، بتحديث لحظي.</p>
	</aside>
</div>

<style>
	.login-page {
		min-height: 100vh;
		display: grid;
		grid-template-columns: minmax(360px, 1fr) 1.1fr;
		background: var(--color-white);
	}
	@media (max-width: 900px) {
		.login-page {
			grid-template-columns: 1fr;
		}
		.login-showcase {
			display: none !important;
		}
	}
	.login-panel {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 40px;
		padding: 36px clamp(24px, 6vw, 80px);
	}
	.login-form-area {
		--stack-gap: 24px;
		width: 100%;
		max-width: 420px;
	}
	.login-form-area h1 {
		font-size: 30px;
		font-weight: 800;
	}
	.login-footnote {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.login-showcase {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 20px;
		padding: 64px;
		color: var(--color-white);
		background:
			radial-gradient(70% 60% at 85% 10%, rgba(31, 107, 88, 0.6) 0%, transparent 60%),
			radial-gradient(50% 50% at 10% 95%, rgba(232, 137, 74, 0.32) 0%, transparent 60%),
			linear-gradient(170deg, var(--color-forest-800) 0%, var(--color-forest-900) 100%);
	}
	.login-showcase h2 {
		font-size: 34px;
		font-weight: 800;
		max-width: 460px;
	}
	.login-showcase p {
		color: #cfdcd5;
		max-width: 420px;
		font-size: 16.5px;
	}
	.showcase-card {
		position: relative;
		overflow: hidden;
		width: min(380px, 100%);
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 26px;
		margin-bottom: 24px;
		border-radius: 24px;
		background: linear-gradient(150deg, #124a3e 0%, var(--color-forest-900) 100%);
		border: 1px solid rgba(255, 255, 255, 0.14);
		box-shadow: 0 40px 80px -30px rgba(0, 0, 0, 0.6);
		animation: rise-in 0.8s var(--ease-out) both;
	}
	.showcase-watermark {
		position: absolute;
		inset-inline-end: -24px;
		bottom: -30px;
		width: 160px;
		height: auto;
		opacity: 0.08;
		filter: brightness(10);
	}
	.showcase-caption {
		font-size: 12.5px;
		color: #b9cbc2;
	}
	.showcase-tier {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.12em;
		color: var(--color-leaf-300);
	}
	.showcase-amount {
		font-size: 34px;
	}
	.showcase-amount small {
		font-size: 14px;
		opacity: 0.7;
	}
	.showcase-meter {
		height: 8px;
		border-radius: 99px;
		background: rgba(255, 255, 255, 0.14);
		overflow: hidden;
	}
	.showcase-meter span {
		display: block;
		width: 65%;
		height: 100%;
		border-radius: 99px;
		background: linear-gradient(90deg, var(--color-leaf-500), var(--color-leaf-300));
	}
</style>
