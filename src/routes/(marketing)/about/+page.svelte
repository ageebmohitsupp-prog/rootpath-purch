<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { ABOUT_CONTENT } from '#lib/content/landingContent.ts';
	import { ABOUT_PAGE_CONTENT } from '#lib/content/companyPages.ts';

</script>

<SeoHead
	title="من نحن — Rootpath"
	description="تعرفوا على Rootpath: شركة سعودية لتوريد احتياجات المنشآت التشغيلية عبر منصة رقمية تجمع الطلب والتسليم والفوترة والسداد."
/>

<section class="about-hero">
	<div class="container about-hero-inner">
		<span class="section-eyebrow">من نحن</span>
		<h1>{ABOUT_PAGE_CONTENT.heading}</h1>
		<p class="about-intro">{ABOUT_PAGE_CONTENT.introduction}</p>
	</div>
</section>

<section class="section-block mission-section">
	<div class="container mission-grid">
		{#each [ABOUT_PAGE_CONTENT.mission, ABOUT_PAGE_CONTENT.vision] as statement (statement.title)}
			<div class="card mission-card">
				<h2>{statement.title}</h2>
				<p>{statement.text}</p>
			</div>
		{/each}
	</div>
</section>

<section class="section-block">
	<div class="container stack principles">
		<h2 class="block-title">ما نلتزم به</h2>
		<div class="principle-grid">
			{#each ABOUT_PAGE_CONTENT.principles as principle (principle.title)}
				<div class="card principle-card">
					<span class="principle-icon"><Icon name="check" size={16} strokeWidth={2.6} /></span>
					<h3>{principle.title}</h3>
					<p class="muted">{principle.text}</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<section class="section-block facts-section">
	<div class="container fact-row">
		{#each ABOUT_CONTENT.facts as fact (fact.label)}
			<div class="fact">
				<strong class="number">{fact.value}</strong>
				<span>{fact.label}</span>
			</div>
		{/each}
	</div>
</section>

<section class="section-block cta">
	<div class="container cta-inner">
		<h2>جاهزون لتبسيط مشتريات منشأتكم؟</h2>
		<div class="row">
			<a class="button button-primary" href="/#join">افتح حساب شركة</a>
			<a class="button button-secondary" href="/#products">تصفح المنتجات</a>
		</div>
	</div>
</section>

<style>
	.about-hero {
		background: var(--color-forest-800);
		color: var(--color-white);
		padding-block: 80px 72px;
	}
	.about-hero-inner {
		max-width: 920px;
	}
	.about-hero .section-eyebrow {
		color: var(--color-leaf-300);
	}
	.about-hero h1 {
		font-size: clamp(30px, 4.4vw, 48px);
		line-height: 1.25;
		font-weight: 800;
		margin: 14px 0 18px;
		text-wrap: balance;
	}
	.about-intro {
		font-size: 18px;
		line-height: 1.9;
		color: #cfe0d9;
		max-width: 70ch;
	}
	.section-block {
		padding-block: 72px;
	}
	.mission-section {
		padding-bottom: 0;
	}
	.mission-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px;
	}
	.mission-card h2 {
		font-size: 22px;
		font-weight: 800;
		margin: 0 0 8px;
		color: var(--color-forest-800);
	}
	.mission-card p {
		font-size: 17px;
		margin: 0;
	}
	.block-title {
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 800;
	}
	.principle-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 16px;
	}
	.principle-card h3 {
		font-size: 17px;
		margin: 12px 0 6px;
	}
	.principle-card p {
		margin: 0;
		font-size: 15px;
	}
	.principle-icon {
		display: inline-grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 10px;
		background: var(--color-forest-50);
		color: var(--color-forest-800);
	}
	.facts-section {
		background: var(--color-forest-900);
		color: #b9cbc2;
		padding-block: 56px;
	}
	.fact-row {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 24px;
		text-align: center;
	}
	.fact strong {
		display: block;
		font-size: clamp(28px, 3.4vw, 40px);
		font-weight: 800;
		color: var(--color-white);
	}
	.cta-inner {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 20px;
	}
	.cta h2 {
		font-size: clamp(22px, 2.8vw, 30px);
		font-weight: 800;
		margin: 0;
	}
	@media (max-width: 900px) {
		.principle-grid,
		.fact-row {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 600px) {
		.mission-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
