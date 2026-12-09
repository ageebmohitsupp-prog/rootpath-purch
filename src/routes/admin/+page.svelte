<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatNumericDate } from '#lib/shared/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const kpis = $derived([
		{ label: 'إجمالي المستحقات على العملاء', halalas: data.overview.totalReceivablesHalalas, href: '/admin/companies' },
		{ label: 'مبيعات هذا الشهر (فواتير)', halalas: data.overview.salesThisMonthHalalas, href: '/admin/orders' }
	]);
	const counters = $derived([
		{ label: 'تحويلات بانتظار الاعتماد', count: data.overview.pendingBankTransfers, href: '/admin/payments', icon: 'bank' as const },
		{ label: 'طلبات للتجهيز والتوصيل', count: data.overview.ordersToFulfil, href: '/admin/orders', icon: 'truck' as const },
		{ label: 'طلبات فتح حساب جديدة', count: data.overview.pendingAccountRequests, href: '/admin/account-requests', icon: 'inbox' as const },
		{ label: 'شركات نشطة', count: data.overview.activeCompanies, href: '/admin/companies', icon: 'building' as const }
	]);
</script>

<svelte:head><title>لوحة الإدارة — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">نظرة عامة</h1>
		<p class="page-description">أهلاً {data.staffUser.fullName}. هذه المهام التي تنتظر فريقكم.</p>
	</div>
</div>

<div class="kpi-row">
	{#each kpis as kpi (kpi.label)}
		<a class="card card-interactive card-dark kpi-big" href={kpi.href}>
			<span>{kpi.label}</span>
			<strong><Money halalas={kpi.halalas} /></strong>
		</a>
	{/each}
</div>

<div class="grid counter-grid">
	{#each counters as counter (counter.label)}
		<a class="card card-interactive counter-card" href={counter.href}>
			<span class="counter-icon"><Icon name={counter.icon} size={20} /></span>
			<strong class="number">{counter.count}</strong>
			<span class="muted small">{counter.label}</span>
		</a>
	{/each}
</div>

<div class="two-columns">
	<section class="card">
		<div class="row-between section-head"><h2 class="card-title">تحويلات بانتظار الاعتماد</h2><a class="small" href="/admin/payments">الكل</a></div>
		{#each data.pendingTransfers as transfer (transfer.id)}
			<a class="list-line" href="/admin/payments#payment-{transfer.id}">
				<span><strong>{transfer.companyName}</strong><br /><span class="muted small number">{transfer.paymentNumber} · {formatNumericDate(transfer.createdAt)}</span></span>
				<strong><Money halalas={transfer.amountHalalas} /></strong>
			</a>
		{:else}
			<p class="empty-state">لا توجد تحويلات معلقة.</p>
		{/each}
	</section>
	<section class="card">
		<div class="row-between section-head"><h2 class="card-title">طلبات للتجهيز والتوصيل</h2><a class="small" href="/admin/orders">الكل</a></div>
		{#each data.ordersToFulfil as order (order.id)}
			<a class="list-line" href="/admin/orders/{order.id}">
				<span><strong>{order.companyName}</strong><br /><span class="muted small number">{order.orderNumber} · {formatNumericDate(order.createdAt)}</span></span>
				<StatusBadge kind="order" status={order.status} />
			</a>
		{:else}
			<p class="empty-state">لا توجد طلبات بانتظار التوصيل.</p>
		{/each}
	</section>
</div>

<style>
	.kpi-row {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: 16px;
		margin-bottom: 16px;
	}
	.kpi-big {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--color-white);
	}
	.kpi-big:hover {
		color: var(--color-white);
	}
	.kpi-big span {
		color: #b9cbc2;
		font-size: 13.5px;
	}
	.kpi-big strong {
		font-size: 30px;
	}
	.counter-grid {
		--grid-min: 200px;
		margin-bottom: 16px;
	}
	.counter-card {
		display: flex;
		flex-direction: column;
		gap: 4px;
		color: var(--color-ink);
	}
	.counter-card strong {
		font-size: 28px;
	}
	.counter-icon {
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--color-forest-100);
		color: var(--color-forest-800);
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 8px;
	}
	.two-columns {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	@media (max-width: 1000px) {
		.two-columns {
			grid-template-columns: 1fr;
		}
	}
	.section-head {
		margin-bottom: 8px;
	}
	.list-line {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 12px 0;
		border-top: 1px solid var(--color-cream-200);
		color: var(--color-ink);
	}
</style>
