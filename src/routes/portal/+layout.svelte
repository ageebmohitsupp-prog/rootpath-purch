<script lang="ts">
	import { page } from '$app/state';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { formatHalalasRounded } from '#lib/shared/money.ts';
	import { ROLE_LABELS_AR } from '#lib/shared/roles.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	interface NavigationItem {
		href: string;
		label: string;
		icon: IconName;
		badge?: number;
		badgeTone?: 'brand' | 'warning';
	}

	const navigationGroups = $derived<{ title: string; items: NavigationItem[] }[]>([
		{
			title: 'عام',
			items: [
				{ href: '/portal', label: 'نظرة عامة', icon: 'dashboard' },
				{ href: '/portal/catalog', label: 'المتجر', icon: 'store' },
				{ href: '/portal/orders', label: 'الطلبات', icon: 'orders', badge: data.pendingApprovalCount, badgeTone: 'warning' }
			]
		},
		{
			title: 'المالية',
			items: [
				{ href: '/portal/invoices', label: 'الفواتير والسداد', icon: 'invoice', badge: data.openInvoiceCount, badgeTone: 'brand' },
				{ href: '/portal/statement', label: 'كشف الحساب', icon: 'statement' }
			]
		}
	]);

	function isActive(href: string): boolean {
		return href === '/portal' ? page.url.pathname === '/portal' : page.url.pathname.startsWith(href);
	}

	const companyInitial = $derived(
		data.currentUser.companyName
			.replace(/^(شركة|مؤسسة)\s+/, '')
			.replace(/^ال/, '')
			.charAt(0)
	);
	const userInitials = $derived(
		data.currentUser.fullName
			.split(' ')
			.slice(0, 2)
			.map((namePart) => namePart.charAt(0))
			.join('')
	);
</script>

<div class="portal-shell">
	<aside class="sidebar no-print">
		<div class="sidebar-brand">
			<a href="/portal" aria-label="الرئيسية"><Logo height={30} /></a>
			<span class="muted small">بوابة المشتريات للشركات</span>
		</div>

		<div class="company-chip">
			<span class="company-avatar">{companyInitial}</span>
			<span class="company-chip-text">
				<strong>{data.currentUser.companyName}</strong>
				<span><span class="company-dot"></span>آجل {data.credit.paymentTermDays} يوماً</span>
			</span>
		</div>

		<nav aria-label="القائمة الرئيسية" class="sidebar-nav">
			{#each navigationGroups as group (group.title)}
				<span class="nav-group-title">{group.title}</span>
				{#each group.items as item (item.href)}
					<a href={item.href} class="nav-link" aria-current={isActive(item.href) ? 'page' : undefined}>
						<Icon name={item.icon} />
						<span class="nav-label">{item.label}</span>
						{#if item.badge}<span class="nav-badge nav-badge-{item.badgeTone} number">{item.badge}</span>{/if}
					</a>
				{/each}
			{/each}
		</nav>

		<a href="/portal/catalog" class="sidebar-credit">
			<span class="sidebar-credit-glow"></span>
			<span class="sidebar-credit-caption">الائتمان المتاح</span>
			<strong class="number">{formatHalalasRounded(data.credit.availableHalalas)} <small>ر.س</small></strong>
			<span class="sidebar-credit-meter"><span style:width="{data.credit.usedPercent}%"></span></span>
			<span class="sidebar-credit-caption">مستخدم {data.credit.usedPercent}٪ من {formatHalalasRounded(data.credit.creditLimitHalalas)}</span>
		</a>
	</aside>

	<div class="portal-main">
		<header class="topbar no-print">
			<form action="/portal/catalog" method="GET" class="topbar-search" role="search">
				<Icon name="search" size={16} />
				<input type="search" name="search" placeholder="ابحث عن منتج أو رمز SKU" aria-label="بحث في المتجر" maxlength="80" />
			</form>
			<div class="row topbar-actions">
				<a href="/portal/cart" class="button button-secondary cart-button" aria-label="السلة">
					<Icon name="cart" />
					<span>السلة</span>
					{#if data.cartItemCount > 0}<span class="cart-count number">{data.cartItemCount}</span>{/if}
				</a>
				<details class="user-menu">
					<summary>
						<span class="user-avatar">{userInitials}</span>
						<span class="user-menu-text">
							<strong>{data.currentUser.fullName}</strong>
							<span>{ROLE_LABELS_AR[data.currentUser.role]}</span>
						</span>
					</summary>
					<div class="user-menu-panel">
						<a href="/portal/account"><Icon name="key" size={16} />الحساب وكلمة المرور</a>
						<form method="POST" action="/logout">
							<button type="submit"><Icon name="logout" size={16} />تسجيل الخروج</button>
						</form>
					</div>
				</details>
			</div>
		</header>

		<main class="portal-content">
			{@render children()}
		</main>
	</div>
</div>

<style>
	.portal-shell {
		min-height: 100vh;
		display: grid;
		grid-template-columns: 260px 1fr;
	}
	@media print {
		.portal-shell {
			display: block;
		}
	}
	@media (max-width: 960px) {
		.portal-shell {
			grid-template-columns: 1fr;
		}
		.sidebar {
			position: static !important;
			height: auto !important;
		}
		.sidebar-nav {
			flex-direction: row !important;
			flex-wrap: wrap;
		}
		.nav-group-title,
		.sidebar-credit {
			display: none !important;
		}
	}
	.sidebar {
		position: sticky;
		top: 0;
		height: 100vh;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 20px 16px;
		background: var(--color-white);
		border-inline-start: 1px solid var(--color-cream-300);
	}
	.sidebar-brand {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 4px 8px;
	}
	.company-chip {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px;
		border: 1px solid var(--color-cream-300);
		border-radius: 12px;
		background: var(--color-cream-50);
	}
	.company-avatar {
		width: 34px;
		height: 34px;
		flex: none;
		border-radius: 9px;
		background: var(--color-forest-100);
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
	}
	.company-chip-text {
		display: flex;
		flex-direction: column;
		line-height: 1.35;
		min-width: 0;
	}
	.company-chip-text strong {
		font-size: 13px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.company-chip-text span {
		font-size: 11.5px;
		color: var(--color-muted);
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.company-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--color-leaf-500);
	}
	.sidebar-nav {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.nav-group-title {
		font-size: 11px;
		font-weight: 600;
		color: var(--color-muted);
		padding: 14px 12px 4px;
	}
	.nav-group-title:first-child {
		padding-top: 4px;
	}
	.nav-link {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 9px 12px;
		border-radius: 10px;
		color: var(--color-ink-soft);
		font-weight: 500;
		font-size: 14px;
		transition:
			background 0.15s,
			color 0.15s;
	}
	.nav-link:hover {
		background: var(--color-cream-200);
		color: var(--color-ink);
	}
	.nav-link[aria-current='page'] {
		background: var(--color-forest-100);
		color: var(--color-forest-800);
		font-weight: 700;
	}
	.nav-label {
		flex: 1;
	}
	.nav-badge {
		min-width: 20px;
		height: 20px;
		padding: 0 6px;
		border-radius: 99px;
		font-size: 11px;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.nav-badge-brand {
		background: var(--color-forest-100);
		color: var(--color-forest-800);
	}
	.nav-badge-warning {
		background: var(--color-warning-bg);
		color: var(--color-warning);
	}
	.sidebar-credit {
		position: relative;
		overflow: hidden;
		margin-top: auto;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 16px;
		border-radius: 14px;
		color: var(--color-white);
		background: linear-gradient(160deg, var(--color-forest-800) 0%, #124a3e 100%);
	}
	.sidebar-credit:hover {
		color: var(--color-white);
	}
	.sidebar-credit-glow {
		position: absolute;
		width: 160px;
		height: 160px;
		border-radius: 50%;
		background: radial-gradient(circle, rgba(232, 137, 74, 0.35), transparent 70%);
		top: -70px;
		left: -60px;
	}
	.sidebar-credit-caption {
		position: relative;
		font-size: 12px;
		color: #b9cbc2;
	}
	.sidebar-credit strong {
		position: relative;
		font-size: 22px;
	}
	.sidebar-credit small {
		font-size: 12px;
		opacity: 0.7;
	}
	.sidebar-credit-meter {
		position: relative;
		height: 6px;
		border-radius: 99px;
		background: rgba(255, 255, 255, 0.14);
		overflow: hidden;
	}
	.sidebar-credit-meter span {
		display: block;
		height: 100%;
		background: linear-gradient(90deg, var(--color-leaf-500), var(--color-leaf-300));
	}

	.portal-main {
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.topbar {
		position: sticky;
		top: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 12px 28px;
		background: rgba(247, 243, 236, 0.85);
		backdrop-filter: saturate(170%) blur(14px);
		-webkit-backdrop-filter: saturate(170%) blur(14px);
		border-bottom: 1px solid var(--color-cream-300);
	}
	.topbar-search {
		flex: 0 1 380px;
		display: flex;
		align-items: center;
		gap: 8px;
		height: 40px;
		padding: 0 12px;
		border-radius: 12px;
		border: 1px solid var(--color-cream-300);
		background: var(--color-white);
		color: var(--color-muted);
	}
	.topbar-search input {
		border: none;
		outline: none;
		background: transparent;
		width: 100%;
		color: var(--color-ink);
	}
	.topbar-search:focus-within {
		border-color: var(--color-forest-700);
		box-shadow: var(--focus-ring);
	}
	.cart-button {
		position: relative;
	}
	.cart-count {
		min-width: 20px;
		height: 20px;
		padding: 0 6px;
		border-radius: 99px;
		background: var(--color-leaf-500);
		color: var(--color-white);
		font-size: 11px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.user-menu {
		position: relative;
	}
	.user-menu summary {
		display: flex;
		align-items: center;
		gap: 10px;
		cursor: pointer;
		list-style: none;
		padding: 4px 6px;
		border-radius: 12px;
	}
	.user-menu summary::-webkit-details-marker {
		display: none;
	}
	.user-menu summary:hover {
		background: var(--color-cream-200);
	}
	.user-avatar {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: var(--color-forest-700);
		color: var(--color-white);
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		font-size: 13px;
	}
	.user-menu-text {
		display: flex;
		flex-direction: column;
		line-height: 1.3;
	}
	.user-menu-text strong {
		font-size: 13.5px;
	}
	.user-menu-text span {
		font-size: 11.5px;
		color: var(--color-muted);
	}
	@media (max-width: 640px) {
		.user-menu-text,
		.cart-button span:not(.cart-count) {
			display: none;
		}
	}
	.user-menu-panel {
		position: absolute;
		inset-inline-end: 0;
		top: calc(100% + 6px);
		min-width: 220px;
		padding: 6px;
		border-radius: 14px;
		background: var(--color-white);
		border: 1px solid var(--color-cream-300);
		box-shadow: var(--shadow-raised);
		display: flex;
		flex-direction: column;
	}
	.user-menu-panel a,
	.user-menu-panel button {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		padding: 10px 12px;
		border-radius: 10px;
		border: none;
		background: none;
		color: var(--color-ink);
		font-size: 14px;
		text-align: start;
	}
	.user-menu-panel a:hover,
	.user-menu-panel button:hover {
		background: var(--color-cream-100);
	}
	.portal-content {
		padding: 28px;
		max-width: 1320px;
		width: 100%;
	}
	@media (max-width: 640px) {
		.portal-content,
		.topbar {
			padding-inline: 16px;
		}
	}
</style>
