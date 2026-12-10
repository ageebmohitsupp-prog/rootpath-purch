<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import { CONTACT_DETAILS } from '#lib/content/landingContent.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const navigationLinks = [
		{ href: '/#categories', label: 'الأقسام' },
		{ href: '/#products', label: 'المنتجات' },
		{ href: '/#how', label: 'كيف تعمل' },
		{ href: '/#features', label: 'المزايا' },
		{ href: '/about', label: 'من نحن' },
		{ href: '/#faq', label: 'الأسئلة الشائعة' }
	];

	const footerColumns = [
		{ title: 'المنصة', links: navigationLinks.slice(0, 4) },
		{
			title: 'الشركة',
			links: [
				{ href: '/about', label: 'من نحن' },
				{ href: '/#join', label: 'افتح حساب' },
				{ href: '/#faq', label: 'الأسئلة الشائعة' },
				{ href: '/login', label: 'دخول العملاء' }
			]
		},
		{
			title: 'قانوني',
			links: [
				{ href: '/privacy', label: 'سياسة الخصوصية' },
				{ href: '/terms', label: 'الشروط والأحكام' }
			]
		}
	];
</script>

<header class="site-header">
	<div class="container header-inner">
		<a href="/" class="brand-link" aria-label="Rootpath الصفحة الرئيسية"><Logo height={32} /></a>
		<nav aria-label="أقسام الصفحة" class="header-nav">
			{#each navigationLinks as link (link.href)}
				<a href={link.href}>{link.label}</a>
			{/each}
		</nav>
		<div class="row header-actions">
			<a class="button button-secondary" href="/login">تسجيل الدخول</a>
			<a class="button button-primary" href="/#join">افتح حساب شركة</a>
		</div>
	</div>
</header>

<main id="top">
	{@render children()}
</main>

<footer class="site-footer">
	<div class="container footer-grid">
		<div class="stack footer-brand">
			<Logo variant="light" height={32} />
			<p>بوابة المشتريات للشركات: طلب، توصيل، فوترة وسداد في مكان واحد.</p>
		</div>
		{#each footerColumns as column (column.title)}
			<div class="stack footer-column">
				<h3>{column.title}</h3>
				{#each column.links as link (link.href)}
					<a href={link.href}>{link.label}</a>
				{/each}
			</div>
		{/each}
		<div class="stack footer-column">
			<h3>تواصل معنا</h3>
			<span class="number">{CONTACT_DETAILS.phone}</span>
			<span>{CONTACT_DETAILS.email}</span>
			<span>{CONTACT_DETAILS.address}</span>
		</div>
	</div>
	<div class="container footer-bottom">
		<span>© {new Date().getFullYear()} Rootpath. جميع الحقوق محفوظة.</span>
		<span>السجل التجاري [—] · الرقم الضريبي [—]</span>
	</div>
</footer>

<style>
	.site-header {
		position: sticky;
		top: 0;
		z-index: 40;
		background: rgba(255, 255, 255, 0.82);
		backdrop-filter: saturate(170%) blur(16px);
		-webkit-backdrop-filter: saturate(170%) blur(16px);
		border-bottom: 1px solid rgba(234, 227, 215, 0.8);
	}
	.header-inner {
		display: flex;
		align-items: center;
		gap: 12px 32px;
		flex-wrap: wrap;
		padding-block: 14px;
	}
	.header-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 24px;
		flex: 1 1 auto;
		font-size: 14.5px;
		font-weight: 500;
	}
	.header-nav a {
		color: #4a5751;
		padding: 8px 0;
	}
	.header-nav a:hover {
		color: var(--color-forest-800);
	}
	@media (max-width: 900px) {
		.header-nav {
			display: none;
		}
		.header-actions {
			margin-inline-start: auto;
		}
	}
	main {
		background: var(--color-white);
	}
	.site-footer {
		background: var(--color-forest-900);
		color: #b9cbc2;
		padding-top: 64px;
		font-size: 14px;
	}
	.footer-grid {
		display: grid;
		gap: 32px;
		grid-template-columns: 2fr repeat(4, 1fr);
	}
	@media (max-width: 800px) {
		.footer-grid {
			grid-template-columns: 1fr 1fr;
		}
	}
	.footer-brand p {
		max-width: 300px;
	}
	.footer-column {
		--stack-gap: 10px;
	}
	.footer-column h3 {
		color: var(--color-white);
		font-size: 15px;
	}
	.footer-column a {
		color: #b9cbc2;
	}
	.footer-column a:hover {
		color: var(--color-white);
	}
	.footer-bottom {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 48px;
		padding-block: 24px;
		border-top: 1px solid rgba(255, 255, 255, 0.08);
		font-size: 13px;
	}
</style>
