<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import ProductIllustration from '#lib/components/ProductIllustration.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { getCategoryTheme } from '#lib/shared/categoryThemes.ts';
	import {
		ABOUT_CONTENT,
		FREQUENTLY_ASKED_QUESTIONS,
		HERO_CONTENT,
		HOW_IT_WORKS_STEPS,
		JOIN_PERKS,
		PLATFORM_FEATURES
	} from '#lib/content/landingContent.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let selectedCategorySlug = $state<string>('all');
	let isSubmittingRequest = $state(false);

	type FeaturedProduct = PageProps['data']['featuredProducts'][number];

	const visibleProducts = $derived(
		selectedCategorySlug === 'all'
			? data.featuredProducts
			: data.featuredProducts.filter((product: FeaturedProduct) => product.categorySlug === selectedCategorySlug)
	);

	const fieldErrors = $derived(form && 'fieldErrors' in form ? (form.fieldErrors ?? {}) : {});
	const submittedValues = $derived(form && 'submittedValues' in form ? (form.submittedValues ?? {}) : {});
	const isRequestSubmitted = $derived(Boolean(form && 'requestSubmitted' in form && form.requestSubmitted));

	const heroChartBars = [42, 58, 49, 71, 64, 86];
</script>

<SeoHead
	title="Rootpath — منصة مشتريات الشركات بالآجل"
	description="Rootpath بوابة مشتريات الشركات في السعودية: أسعار تعاقدية، حد ائتماني ودفع آجل، فواتير ضريبية متوافقة مع زاتكا، وكشف حساب لحظي."
	canonicalPath="/"
	structuredData={data.structuredData}
/>

<!-- ═══ Hero ═══ -->
<section class="hero">
	<span class="hero-grid" aria-hidden="true"></span>
	<div class="container hero-inner">
		<div class="hero-copy">
			<span class="hero-badge animate-rise"><span class="hero-badge-dot">جديد</span>{HERO_CONTENT.badge}</span>
			<h1 class="hero-title animate-rise">
				{HERO_CONTENT.titleFirstLine}<br /><span class="hero-title-accent">{HERO_CONTENT.titleSecondLine}</span>
			</h1>
			<p class="hero-description animate-rise">{HERO_CONTENT.description}</p>
			<div class="row animate-rise">
				<a class="button button-accent button-large" href="#join">افتح حساب شركتك</a>
				<a class="button button-large hero-secondary-button" href="/login">دخول العملاء</a>
			</div>
			<ul class="hero-trust">
				{#each HERO_CONTENT.trustPoints as trustPoint (trustPoint)}
					<li><Icon name="check" size={16} strokeWidth={2.4} />{trustPoint}</li>
				{/each}
			</ul>
		</div>

		<div class="hero-visual" aria-hidden="true">
			<div class="preview-window">
				<div class="preview-toolbar"><span></span><span></span><span></span></div>
				<div class="preview-body">
					<span class="preview-label">نظرة عامة</span>
					<div class="preview-kpis">
						<div class="preview-kpi">
							<span>مشتريات الشهر</span>
							<strong class="number">33,292.50</strong>
							<em>▲ ضمن الميزانية</em>
						</div>
						<div class="preview-kpi">
							<span>فواتير مستحقة</span>
							<strong class="number">4</strong>
							<em class="preview-kpi-muted">أقربها بعد يومين</em>
						</div>
					</div>
					<div class="preview-chart">
						<span class="preview-chart-title">المشتريات الشهرية</span>
						<div class="preview-bars">
							{#each heroChartBars as barHeight, barIndex (barIndex)}
								<span style:height="{barHeight}%" style:animation-delay="{barIndex * 70}ms" class:preview-bar-current={barIndex === heroChartBars.length - 1}></span>
							{/each}
						</div>
					</div>
				</div>
			</div>
			<div class="credit-card-float">
				<img src="/brand/rootpath-mark.webp" alt="" class="credit-card-watermark" width="120" height="117" />
				<div class="row-between">
					<span class="credit-card-caption">خط الائتمان التجاري</span>
					<span class="credit-card-tier">GOLD</span>
				</div>
				<span class="credit-card-caption">المتاح للطلب</span>
				<strong class="number credit-card-amount">52,307.50 <small>ر.س</small></strong>
				<span class="credit-card-meter"><span style:width="65%"></span></span>
			</div>
			<div class="toast-float">
				<span class="toast-icon"><Icon name="check" size={14} strokeWidth={3} /></span>
				<span><strong>تم سداد الفاتورة</strong><br /><span class="number">INV-2026-1162 · 26,461.50</span> ر.س</span>
			</div>
		</div>
	</div>
</section>

<!-- ═══ Categories ═══ -->
<section id="categories" class="section">
	<div class="container">
		<div class="section-heading">
			<span class="section-eyebrow">الأقسام</span>
			<h2>كل ما تحتاجه منشأتك، من مورّد واحد</h2>
			<p>بدلاً من عشرات الموردين والفواتير: طلب واحد، توصيل واحد، وكشف حساب واحد.</p>
		</div>
		<div class="category-grid">
			{#each data.categories as category (category.id)}
				{@const theme = getCategoryTheme(category.slug)}
				<a class="category-card card-interactive" href="#products" style:background={theme.background} style:color={theme.ink} onclick={() => (selectedCategorySlug = category.slug)}>
					<strong>{category.nameAr}</strong>
					<span>{category.descriptionAr}</span>
					<span class="category-card-arrow"><Icon name="arrowLeft" size={16} /></span>
				</a>
			{/each}
		</div>
	</div>
</section>

<!-- ═══ Featured products ═══ -->
<section id="products" class="section section-cream">
	<div class="container">
		<div class="section-heading section-heading-split">
			<div>
				<span class="section-eyebrow">المنتجات</span>
				<h2>الأكثر طلباً من الشركات</h2>
			</div>
			<div class="tabs" role="tablist" aria-label="تصفية حسب القسم">
				<button type="button" role="tab" class="tab" aria-selected={selectedCategorySlug === 'all'} aria-current={selectedCategorySlug === 'all' ? 'page' : undefined} onclick={() => (selectedCategorySlug = 'all')}>الكل</button>
				{#each data.categories as category (category.id)}
					<button type="button" role="tab" class="tab" aria-selected={selectedCategorySlug === category.slug} aria-current={selectedCategorySlug === category.slug ? 'page' : undefined} onclick={() => (selectedCategorySlug = category.slug)}>{category.nameAr}</button>
				{/each}
			</div>
		</div>

		<div class="grid product-grid">
			{#each visibleProducts as product (product.id)}
				<article class="card card-interactive product-card">
					<ProductIllustration categorySlug={product.categorySlug} imageKey={product.imageKey} height={160} />
					<span class="product-category">{product.categoryNameAr}</span>
					<h3>{product.nameAr}</h3>
					<span class="muted small">{product.unitLabelAr}</span>
					<div class="row-between product-card-footer">
						<span class="muted small">سعر تعاقدي للعملاء</span>
						<a class="button button-secondary button-small" href="/login">اعرض السعر</a>
					</div>
				</article>
			{:else}
				<p class="empty-state">لا توجد منتجات مميزة في هذا القسم حالياً.</p>
			{/each}
		</div>
		<p class="products-footnote">
			<a href="/login">سجّلوا الدخول</a> لتصفح الكتالوج الكامل وأسعاركم الخاصة
		</p>
	</div>
</section>

<!-- ═══ How it works ═══ -->
<section id="how" class="section">
	<div class="container">
		<div class="section-heading">
			<span class="section-eyebrow">كيف تعمل</span>
			<h2>من فتح الحساب إلى أول طلب في 4 خطوات</h2>
			<p>إجراءات واضحة، وفريق يرافقك من اليوم الأول.</p>
		</div>
		<ol class="steps">
			{#each HOW_IT_WORKS_STEPS as step, stepIndex (step.title)}
				<li class="card step-card">
					<span class="step-number step-number-{step.tone} number">{stepIndex + 1}</span>
					<h3>{step.title}</h3>
					<p class="muted">{step.text}</p>
				</li>
			{/each}
		</ol>
	</div>
</section>

<!-- ═══ Features ═══ -->
<section id="features" class="section section-cream">
	<div class="container">
		<div class="section-heading">
			<span class="section-eyebrow">لماذا Rootpath</span>
			<h2>مصمّمة لإدارات المشتريات والمالية</h2>
		</div>
		<div class="features-layout">
			<div class="card card-dark credit-feature">
				<span class="credit-feature-tag">حد ائتماني لكل شركة</span>
				<h3>اطلبوا الآن، وادفعوا خلال 30 يوماً</h3>
				<p>حد ائتماني يُعتمد حسب حجم تعاملكم، يظهر رصيده المتاح لحظياً قبل كل طلب، ويتجدد مع كل سداد.</p>
				<div class="credit-feature-meter">
					<div class="row-between small"><span>المستخدم</span><span>المتاح</span></div>
					<span class="credit-card-meter"><span style:width="65%"></span></span>
					<div class="row-between"><strong class="number">97,692</strong><strong class="number">52,308</strong></div>
				</div>
			</div>
			<div class="feature-grid">
				{#each PLATFORM_FEATURES as feature (feature.title)}
					<div class="card feature-card">
						<span class="feature-icon feature-icon-{feature.tone}"><Icon name={feature.icon} size={20} /></span>
						<h3>{feature.title}</h3>
						<p class="muted">{feature.text}</p>
					</div>
				{/each}
			</div>
		</div>
	</div>
</section>

<!-- ═══ About ═══ -->
<section id="about" class="section">
	<div class="container about-layout">
		<div class="stack">
			<span class="section-eyebrow">من نحن</span>
			<h2 class="about-title">{ABOUT_CONTENT.title}</h2>
			<p class="muted about-text">{ABOUT_CONTENT.text}</p>
			<ul class="value-list">
				{#each ABOUT_CONTENT.values as value (value)}
					<li><Icon name="check" size={16} strokeWidth={2.4} />{value}</li>
				{/each}
			</ul>
			<a class="about-more" href="/about">اعرفوا أكثر عنا وكلمة الرئيس التنفيذي ←</a>
		</div>
		<div class="fact-grid">
			{#each ABOUT_CONTENT.facts as fact (fact.label)}
				<div class="card fact-card">
					<strong class="number">{fact.value}</strong>
					<span class="muted">{fact.label}</span>
				</div>
			{/each}
		</div>
	</div>
</section>

<!-- ═══ Join ═══ -->
<section id="join" class="section join-section">
	<div class="container join-layout">
		<div class="stack join-copy">
			<span class="section-eyebrow join-eyebrow">افتح حساب شركة</span>
			<h2>ابدأوا الطلب بالآجل خلال يومي عمل</h2>
			<p>أرسلوا بيانات المنشأة، وسيتواصل معكم مدير حساب لاعتماد الحد الائتماني وتفعيل حسابات فريقكم.</p>
			<ul class="perk-list">
				{#each JOIN_PERKS as perk (perk)}
					<li><span class="perk-check"><Icon name="check" size={14} strokeWidth={3} /></span>{perk}</li>
				{/each}
			</ul>
		</div>

		<div class="card join-card">
			{#if isRequestSubmitted}
				<div class="stack join-success" role="status">
					<span class="join-success-icon"><Icon name="check" size={28} strokeWidth={2.6} /></span>
					<h3>استلمنا طلبكم</h3>
					<p class="muted">سيتواصل معكم مدير الحساب خلال يوم عمل لإكمال التحقق واعتماد الحد الائتماني.</p>
				</div>
			{:else}
				<form
					method="POST"
					action="?/requestAccount"
					class="stack"
					novalidate
					use:enhance={() => {
						isSubmittingRequest = true;
						return async ({ update }) => {
							await update({ reset: false });
							isSubmittingRequest = false;
						};
					}}
				>
					{#if form && 'formError' in form && form.formError}
						<p class="alert alert-error" role="alert">{form.formError}</p>
					{/if}
					<div class="form-grid">
						{@render textField('companyName', 'اسم المنشأة', 'text', 'organization')}
						{@render textField('commercialRegistrationNumber', 'رقم السجل التجاري', 'text', 'off', 'numeric')}
						{@render textField('contactName', 'اسم المسؤول', 'text', 'name')}
						{@render textField('phone', 'رقم الجوال', 'tel', 'tel', 'tel')}
					</div>
					{@render textField('email', 'البريد الإلكتروني للعمل', 'email', 'email', 'email')}

					<fieldset class="volume-fieldset">
						<legend class="field-label">حجم المشتريات الشهري المتوقع</legend>
						<div class="volume-options">
							{#each data.expectedVolumeOptions as option (option.value)}
								<label class="volume-option">
									<input type="radio" name="expectedMonthlyVolume" value={option.value} checked={(submittedValues.expectedMonthlyVolume ?? '20k_50k') === option.value} />
									<span>{option.label}</span>
								</label>
							{/each}
						</div>
						{#if fieldErrors.expectedMonthlyVolume}<span class="field-error">{fieldErrors.expectedMonthlyVolume}</span>{/if}
					</fieldset>

					<div class="honeypot" aria-hidden="true">
						<label>الموقع <input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
					</div>

					<button class="button button-primary button-large button-block" disabled={isSubmittingRequest}>
						{isSubmittingRequest ? 'جارٍ الإرسال…' : 'إرسال طلب فتح الحساب'}
					</button>
					<p class="muted small join-privacy">بالإرسال توافقون على <a href="/terms">الشروط والأحكام</a> و<a href="/privacy">سياسة الخصوصية</a>. لا نشارك بياناتكم لأغراض تسويقية.</p>
				</form>
			{/if}
		</div>
	</div>
</section>

{#snippet textField(fieldName: string, label: string, inputType: string, autocomplete: string, inputMode: 'text' | 'numeric' | 'tel' | 'email' = 'text')}
	<label class="field">
		<span class="field-label">{label}</span>
		<input
			class="input"
			class:input-ltr={inputType !== 'text'}
			type={inputType}
			name={fieldName}
			inputmode={inputMode}
			autocomplete={autocomplete as 'on'}
			value={submittedValues[fieldName] ?? ''}
			aria-invalid={fieldErrors[fieldName] ? 'true' : undefined}
			required
			maxlength="160"
		/>
		{#if fieldErrors[fieldName]}<span class="field-error">{fieldErrors[fieldName]}</span>{/if}
	</label>
{/snippet}

<!-- ═══ FAQ ═══ -->
<section id="faq" class="section section-cream">
	<div class="container faq-layout">
		<div class="section-heading">
			<span class="section-eyebrow">الأسئلة الشائعة</span>
			<h2>كل ما تودون معرفته</h2>
		</div>
		<div class="stack faq-list">
			{#each FREQUENTLY_ASKED_QUESTIONS as faq, faqIndex (faq.question)}
				<details class="faq-item" open={faqIndex === 0}>
					<summary>
						<span>{faq.question}</span>
						<span class="faq-toggle"><Icon name="plus" size={16} strokeWidth={2.4} /></span>
					</summary>
					<p class="muted">{faq.answer}</p>
				</details>
			{/each}
		</div>
	</div>
</section>

<style>
	/* ── Hero ── */
	.hero {
		position: relative;
		overflow: hidden;
		color: var(--color-white);
		background:
			radial-gradient(70% 60% at 85% 10%, rgba(31, 107, 88, 0.55) 0%, transparent 60%),
			radial-gradient(50% 50% at 5% 95%, rgba(232, 137, 74, 0.32) 0%, transparent 60%),
			linear-gradient(170deg, var(--color-forest-800) 0%, var(--color-forest-900) 100%);
	}
	.hero-grid {
		position: absolute;
		inset: 0;
		background-image: linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
		background-size: 44px 44px;
		mask-image: radial-gradient(70% 70% at 50% 40%, #000 30%, transparent 100%);
		pointer-events: none;
	}
	.hero-inner {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 56px;
		padding-block: 88px 110px;
	}
	.hero-copy {
		flex: 1 1 480px;
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
	.hero-badge {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 10px;
		padding: 6px 14px 6px 6px;
		border-radius: 99px;
		background: rgba(255, 255, 255, 0.08);
		border: 1px solid rgba(255, 255, 255, 0.14);
		font-size: 13.5px;
		color: #d3e6dc;
	}
	.hero-badge-dot {
		padding: 2px 10px;
		border-radius: 99px;
		background: var(--color-leaf-500);
		color: var(--color-white);
		font-weight: 700;
		font-size: 12px;
	}
	.hero-title {
		font-size: clamp(36px, 5.4vw, 62px);
		font-weight: 800;
		line-height: 1.15;
		letter-spacing: -0.03em;
		animation-delay: 0.08s;
	}
	.hero-title-accent {
		background: linear-gradient(90deg, #f7c9a0, var(--color-leaf-300));
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}
	.hero-description {
		font-size: 17.5px;
		color: #cfdcd5;
		max-width: 560px;
		animation-delay: 0.16s;
	}
	.hero-secondary-button {
		background: rgba(255, 255, 255, 0.08);
		border-color: rgba(255, 255, 255, 0.22);
		color: var(--color-white);
	}
	.hero-secondary-button:hover {
		background: rgba(255, 255, 255, 0.14);
		color: var(--color-white);
	}
	.hero-trust {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 10px 22px;
		font-size: 13.5px;
		color: #b9cbc2;
	}
	.hero-trust li {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.hero-trust :global(svg) {
		color: var(--color-leaf-300);
	}

	.hero-visual {
		position: relative;
		flex: 1 1 420px;
		min-height: 400px;
	}
	.preview-window {
		border-radius: 22px;
		background: rgba(255, 255, 255, 0.96);
		color: var(--color-ink);
		box-shadow: 0 40px 80px -30px rgba(0, 0, 0, 0.55);
		overflow: hidden;
		animation: rise-in 0.8s 0.2s var(--ease-out) both;
	}
	.preview-toolbar {
		display: flex;
		gap: 6px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--color-cream-300);
		background: var(--color-cream-50);
	}
	.preview-toolbar span {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--color-cream-400);
	}
	.preview-body {
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.preview-label {
		font-weight: 700;
	}
	.preview-kpis {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.preview-kpi {
		display: flex;
		flex-direction: column;
		padding: 14px;
		border-radius: 14px;
		border: 1px solid var(--color-cream-300);
		font-size: 12.5px;
		color: var(--color-muted);
	}
	.preview-kpi strong {
		font-size: 22px;
		color: var(--color-ink);
	}
	.preview-kpi em {
		font-style: normal;
		color: var(--color-success);
		font-weight: 600;
	}
	.preview-kpi .preview-kpi-muted {
		color: var(--color-muted);
		font-weight: 500;
	}
	.preview-chart {
		padding: 14px;
		border-radius: 14px;
		border: 1px solid var(--color-cream-300);
	}
	.preview-chart-title {
		font-size: 12.5px;
		color: var(--color-muted);
	}
	.preview-bars {
		height: 110px;
		display: flex;
		align-items: flex-end;
		gap: 12px;
		margin-top: 10px;
	}
	.preview-bars span {
		flex: 1;
		border-radius: 8px 8px 4px 4px;
		background: linear-gradient(180deg, #b9cbc2, #d3e6dc);
		transform-origin: bottom;
		animation: grow-up 0.9s var(--ease-out) both;
	}
	.preview-bars .preview-bar-current {
		background: linear-gradient(180deg, var(--color-forest-700), var(--color-forest-500));
	}
	.credit-card-float {
		position: absolute;
		inset-inline-start: -28px;
		bottom: -36px;
		width: 280px;
		padding: 20px;
		border-radius: 20px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		overflow: hidden;
		background: linear-gradient(150deg, #124a3e 0%, var(--color-forest-900) 100%);
		border: 1px solid rgba(255, 255, 255, 0.12);
		box-shadow: 0 30px 60px -24px rgba(0, 0, 0, 0.6);
		animation: rise-in 0.8s 0.45s var(--ease-out) both;
	}
	.credit-card-watermark {
		position: absolute;
		inset-inline-end: -18px;
		bottom: -24px;
		width: 120px;
		height: auto;
		opacity: 0.08;
		filter: brightness(10);
	}
	.credit-card-caption {
		font-size: 12px;
		color: #b9cbc2;
	}
	.credit-card-tier {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.12em;
		color: var(--color-leaf-300);
	}
	.credit-card-amount {
		font-size: 28px;
	}
	.credit-card-amount small {
		font-size: 13px;
		opacity: 0.7;
	}
	.credit-card-meter {
		display: block;
		height: 8px;
		border-radius: 99px;
		background: rgba(255, 255, 255, 0.14);
		overflow: hidden;
	}
	.credit-card-meter span {
		display: block;
		height: 100%;
		border-radius: 99px;
		background: linear-gradient(90deg, var(--color-leaf-500), var(--color-leaf-300));
	}
	.toast-float {
		position: absolute;
		inset-inline-end: -12px;
		top: -22px;
		display: flex;
		gap: 10px;
		align-items: center;
		padding: 12px 16px;
		border-radius: 14px;
		background: var(--color-white);
		color: var(--color-ink);
		font-size: 12.5px;
		line-height: 1.5;
		box-shadow: 0 20px 40px -16px rgba(0, 0, 0, 0.45);
		animation: rise-in 0.8s 0.7s var(--ease-out) both;
	}
	.toast-icon {
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: #10b981;
		color: var(--color-white);
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
	}
	@media (max-width: 700px) {
		.credit-card-float,
		.toast-float {
			position: static;
			width: auto;
			margin-top: 16px;
		}
	}

	/* ── Sections ── */
	.section {
		padding-block: 96px;
	}
	.section-cream {
		background: var(--color-cream-50);
	}
	.section-heading {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-bottom: 40px;
		max-width: 640px;
	}
	.section-heading h2,
	.about-title,
	.join-copy h2 {
		font-size: clamp(26px, 3.4vw, 38px);
		font-weight: 800;
	}
	.section-heading p {
		color: var(--color-muted);
		font-size: 16.5px;
	}
	.section-heading-split {
		max-width: none;
		flex-direction: row;
		align-items: flex-end;
		justify-content: space-between;
		flex-wrap: wrap;
	}

	.category-grid {
		display: grid;
		gap: 16px;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
	}
	.category-card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-height: 150px;
		padding: 22px;
		border-radius: var(--radius-large);
		border: 1px solid rgba(14, 61, 51, 0.06);
	}
	.category-card strong {
		font-size: 17px;
	}
	.category-card span {
		font-size: 13.5px;
		opacity: 0.85;
	}
	.category-card-arrow {
		position: absolute;
		bottom: 18px;
		inset-inline-end: 18px;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.7);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.product-grid {
		--grid-min: 230px;
	}
	.product-card {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 14px;
	}
	.product-card h3 {
		font-size: 15.5px;
		margin-top: 6px;
	}
	.product-category {
		font-size: 12px;
		font-weight: 600;
		color: var(--color-leaf-700);
		margin-top: 8px;
	}
	.product-card-footer {
		margin-top: auto;
		padding-top: 12px;
		border-top: 1px solid var(--color-cream-200);
	}
	.products-footnote {
		margin-top: 28px;
		text-align: center;
		color: var(--color-muted);
	}
	.products-footnote a {
		font-weight: 700;
	}

	.steps {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 16px;
		grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
	}
	.step-card {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.step-card h3 {
		font-size: 17px;
	}
	.step-number {
		width: 44px;
		height: 44px;
		border-radius: 14px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 800;
		font-size: 18px;
	}
	.step-number-brand,
	.feature-icon-brand {
		background: var(--color-forest-100);
		color: var(--color-forest-800);
	}
	.step-number-leaf,
	.feature-icon-leaf {
		background: var(--color-leaf-100);
		color: var(--color-leaf-700);
	}
	.step-number-success,
	.feature-icon-success {
		background: var(--color-success-bg);
		color: var(--color-success);
	}
	.step-number-info,
	.feature-icon-info {
		background: var(--color-info-bg);
		color: var(--color-info);
	}
	.feature-icon-neutral {
		background: var(--color-cream-200);
		color: var(--color-forest-800);
	}

	.features-layout {
		display: grid;
		gap: 16px;
		grid-template-columns: minmax(280px, 1fr) 2fr;
	}
	@media (max-width: 900px) {
		.features-layout {
			grid-template-columns: 1fr;
		}
	}
	.credit-feature {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 28px;
	}
	.credit-feature h3 {
		font-size: 24px;
	}
	.credit-feature p {
		color: #cfdcd5;
	}
	.credit-feature-tag {
		align-self: flex-start;
		padding: 4px 12px;
		border-radius: 99px;
		background: rgba(232, 137, 74, 0.2);
		color: #f7c9a0;
		font-size: 12.5px;
		font-weight: 700;
	}
	.credit-feature-meter {
		margin-top: auto;
		display: flex;
		flex-direction: column;
		gap: 8px;
		color: #b9cbc2;
	}
	.credit-feature-meter strong {
		color: var(--color-white);
		font-size: 20px;
	}
	.feature-grid {
		display: grid;
		gap: 16px;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
	}
	.feature-card {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.feature-card h3 {
		font-size: 16px;
	}
	.feature-icon {
		width: 42px;
		height: 42px;
		border-radius: 12px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.about-layout {
		display: grid;
		gap: 48px;
		grid-template-columns: 1.2fr 1fr;
		align-items: center;
	}
	@media (max-width: 900px) {
		.about-layout {
			grid-template-columns: 1fr;
		}
	}
	.about-more {
		font-weight: 700;
		color: var(--color-forest-700);
	}
	.about-text {
		font-size: 16.5px;
	}
	.value-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.value-list li {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 8px 14px;
		border-radius: 99px;
		background: var(--color-forest-50);
		color: var(--color-forest-800);
		font-weight: 600;
		font-size: 14px;
	}
	.fact-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	.fact-card strong {
		display: block;
		font-size: 30px;
		font-weight: 800;
		color: var(--color-forest-800);
	}

	.join-section {
		background:
			radial-gradient(60% 70% at 0% 0%, rgba(232, 137, 74, 0.25), transparent 60%),
			linear-gradient(160deg, var(--color-forest-800), var(--color-forest-900));
		color: var(--color-white);
	}
	.join-layout {
		display: grid;
		gap: 48px;
		grid-template-columns: 1fr 1.1fr;
		align-items: center;
	}
	@media (max-width: 900px) {
		.join-layout {
			grid-template-columns: 1fr;
		}
	}
	.join-copy p {
		color: #cfdcd5;
		font-size: 16.5px;
	}
	.join-eyebrow {
		color: #f7c9a0;
	}
	.perk-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.perk-list li {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.perk-check {
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--color-leaf-500);
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
	}
	.join-card {
		color: var(--color-ink);
		padding: 28px;
		box-shadow: 0 40px 80px -40px rgba(0, 0, 0, 0.6);
	}
	.volume-fieldset {
		border: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.volume-options {
		display: grid;
		gap: 8px;
		grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
	}
	.volume-option {
		position: relative;
	}
	.volume-option input {
		position: absolute;
		opacity: 0;
	}
	.volume-option span {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 44px;
		padding: 0 10px;
		border-radius: 12px;
		border: 1.5px solid var(--color-cream-300);
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.15s;
	}
	.volume-option input:checked + span {
		border-color: var(--color-forest-700);
		background: var(--color-forest-50);
	}
	.volume-option input:focus-visible + span {
		box-shadow: var(--focus-ring);
	}
	.honeypot {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.join-privacy {
		text-align: center;
	}
	.join-success {
		align-items: center;
		text-align: center;
		padding: 32px 8px;
	}
	.join-success-icon {
		width: 64px;
		height: 64px;
		border-radius: 50%;
		background: var(--color-success-bg);
		color: var(--color-success);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.faq-layout {
		display: grid;
		gap: 32px;
		grid-template-columns: 1fr 2fr;
	}
	@media (max-width: 900px) {
		.faq-layout {
			grid-template-columns: 1fr;
		}
	}
	.faq-list {
		--stack-gap: 12px;
	}
	.faq-item {
		background: var(--color-white);
		border: 1px solid var(--color-cream-300);
		border-radius: 18px;
		padding: 18px 22px;
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
	}
	.faq-item[open] {
		border-color: var(--color-cream-400);
		box-shadow: 0 20px 40px -30px rgba(14, 40, 33, 0.3);
	}
	.faq-item summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		font-weight: 700;
		font-size: 16px;
		cursor: pointer;
		list-style: none;
	}
	.faq-item summary::-webkit-details-marker {
		display: none;
	}
	.faq-item p {
		margin-top: 10px;
	}
	.faq-toggle {
		width: 32px;
		height: 32px;
		border-radius: 10px;
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-cream-200);
		transition:
			transform 0.25s,
			background 0.2s;
	}
	.faq-item[open] .faq-toggle {
		transform: rotate(45deg);
		background: var(--color-forest-700);
		color: var(--color-white);
	}
</style>
