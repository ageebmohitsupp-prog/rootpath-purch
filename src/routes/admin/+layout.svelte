<script lang="ts">
	import { page } from '$app/state';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { ROLE_LABELS_AR } from '#lib/shared/roles.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	interface AdminNavigationItem {
		href: string;
		label: string;
		icon: IconName;
		badge?: number;
		visible: boolean;
	}

	const navigationItems = $derived<AdminNavigationItem[]>([
		{ href: '/admin', label: 'نظرة عامة', icon: 'dashboard', visible: true },
		{ href: '/admin/payments', label: 'اعتماد التحويلات', icon: 'bank', badge: data.overview.pendingBankTransfers, visible: true },
		{ href: '/admin/orders', label: 'الطلبات والتوصيل', icon: 'truck', badge: data.overview.ordersToFulfil, visible: true },
		{ href: '/admin/account-requests', label: 'طلبات فتح الحساب', icon: 'inbox', badge: data.overview.pendingAccountRequests, visible: data.staffPermissions.canManageCompanies },
		{ href: '/admin/companies', label: 'الشركات وحدود الائتمان', icon: 'building', visible: data.staffPermissions.canManageCompanies },
		{ href: '/admin/products', label: 'المنتجات والأسعار', icon: 'box', visible: data.staffPermissions.canManageProducts },
		{ href: '/admin/audit-log', label: 'سجل التدقيق', icon: 'log', visible: true }
	]);

	function isActive(href: string): boolean {
		return href === '/admin' ? page.url.pathname === '/admin' : page.url.pathname.startsWith(href);
	}
</script>

<div class="admin-shell">
	<aside class="admin-sidebar no-print">
		<div class="admin-brand">
			<Logo variant="light" height={28} />
			<span class="admin-tag">لوحة الإدارة</span>
		</div>
		<nav aria-label="قائمة الإدارة" class="admin-nav">
			{#each navigationItems.filter((item) => item.visible) as item (item.href)}
				<a href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}>
					<Icon name={item.icon} />
					<span>{item.label}</span>
					{#if item.badge}<span class="admin-badge number">{item.badge}</span>{/if}
				</a>
			{/each}
		</nav>
		<div class="admin-user">
			<strong>{data.staffUser.fullName}</strong>
			<span>{ROLE_LABELS_AR[data.staffUser.role]}</span>
			<div class="row admin-user-actions">
				<a href="/admin/account">كلمة المرور</a>
				<form method="POST" action="/logout"><button>تسجيل الخروج</button></form>
			</div>
		</div>
	</aside>
	<main class="admin-content">
		{@render children()}
	</main>
</div>

<style>
	.admin-shell {
		min-height: 100vh;
		display: grid;
		grid-template-columns: 250px 1fr;
	}
	@media (max-width: 960px) {
		.admin-shell {
			grid-template-columns: 1fr;
		}
		.admin-sidebar {
			position: static !important;
			height: auto !important;
		}
	}
	@media print {
		.admin-shell {
			display: block;
		}
	}
	.admin-sidebar {
		position: sticky;
		top: 0;
		height: 100vh;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 24px;
		padding: 22px 14px;
		background: var(--color-forest-900);
		color: #cfdcd5;
	}
	.admin-brand {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 0 8px;
	}
	.admin-tag {
		align-self: flex-start;
		padding: 2px 10px;
		border-radius: 99px;
		background: rgba(232, 137, 74, 0.2);
		color: #f7c9a0;
		font-size: 12px;
		font-weight: 700;
	}
	.admin-nav {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.admin-nav a {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 12px;
		border-radius: 10px;
		color: #cfdcd5;
		font-size: 14px;
		font-weight: 500;
	}
	.admin-nav a span:not(.admin-badge) {
		flex: 1;
	}
	.admin-nav a:hover {
		background: rgba(255, 255, 255, 0.06);
		color: var(--color-white);
	}
	.admin-nav a[aria-current='page'] {
		background: rgba(255, 255, 255, 0.1);
		color: var(--color-white);
		font-weight: 700;
	}
	.admin-badge {
		min-width: 22px;
		height: 20px;
		padding: 0 6px;
		border-radius: 99px;
		background: var(--color-leaf-500);
		color: var(--color-white);
		font-size: 11px;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.admin-user {
		margin-top: auto;
		display: flex;
		flex-direction: column;
		padding: 14px;
		border-radius: 14px;
		background: rgba(255, 255, 255, 0.05);
		font-size: 13px;
	}
	.admin-user strong {
		color: var(--color-white);
	}
	.admin-user-actions {
		margin-top: 8px;
		--row-gap: 14px;
	}
	.admin-user a,
	.admin-user button {
		color: #f7c9a0;
		background: none;
		border: none;
		padding: 0;
		font-size: 13px;
	}
	.admin-content {
		min-width: 0;
		padding: 32px;
		max-width: 1360px;
	}
</style>
