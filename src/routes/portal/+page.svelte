<script lang="ts">
	import CreditLineCard from '#lib/components/CreditLineCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import ProductIllustration from '#lib/components/ProductIllustration.svelte';
	import SpendingChart from '#lib/components/SpendingChart.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { getCategoryTheme } from '#lib/shared/categoryThemes.ts';
	import { formatArabicDate, formatNumericDate } from '#lib/shared/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const firstName = $derived(data.currentUser.fullName.split(' ')[0]);
	const greeting = $derived(new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير');
	const spendingThisPeriod = $derived(data.monthlySpending.reduce((sum, bar) => sum + bar.totalHalalas, 0));
	const currentMonth = $derived(data.monthlySpending.at(-1));
	const overdueHalalas = $derived(data.aging.overdue1To30Halalas + data.aging.overdue31To60Halalas + data.aging.overdueOver60Halalas);
</script>

<svelte:head><title>نظرة عامة — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<p class="muted small">{formatArabicDate(new Date())}</p>
		<h1 class="page-title">{greeting}، {firstName}</h1>
	</div>
	<div class="row">
		{#if data.permissions.canPayInvoices && data.openInvoiceCount > 0}
			<a class="button button-secondary" href="/portal/invoices"><Icon name="card" />سداد المستحقات</a>
		{/if}
		<a class="button button-primary" href="/portal/catalog"><Icon name="plus" />طلب جديد</a>
	</div>
</div>

<div class="dashboard-top animate-rise">
	<CreditLineCard credit={data.credit} companyName={data.currentUser.companyName} nextDueDate={data.nextDueDate} />
	<div class="kpi-grid">
		<div class="card kpi-card">
			<span class="kpi-label">مشتريات {currentMonth?.monthLabelAr ?? 'الشهر'}</span>
			<strong class="kpi-value"><Money halalas={currentMonth?.totalHalalas ?? 0} rounded /></strong>
			<span class="badge badge-brand">شاملة الضريبة</span>
		</div>
		<div class="card kpi-card">
			<span class="kpi-label">فواتير مستحقة</span>
			<strong class="kpi-value number">{data.openInvoiceCount}</strong>
			<span class="muted small">بإجمالي <Money halalas={data.aging.totalOutstandingHalalas} rounded /></span>
		</div>
		<div class="card kpi-card">
			<span class="kpi-label">المتأخرات</span>
			<strong class="kpi-value" class:kpi-danger={overdueHalalas > 0}><Money halalas={overdueHalalas} rounded /></strong>
			<span class="badge {overdueHalalas > 0 ? 'badge-danger' : 'badge-success'}">{overdueHalalas > 0 ? 'تحتاج سداد' : 'لا متأخرات'}</span>
		</div>
		<div class="card kpi-card">
			<span class="kpi-label">بانتظار الموافقة</span>
			<strong class="kpi-value number">{data.pendingApprovalCount}</strong>
			<a class="small" href="/portal/orders?status=pending_approval">عرض الطلبات</a>
		</div>
	</div>
</div>

<div class="dashboard-grid">
	<section class="card chart-card">
		<div class="row-between">
			<div>
				<h2 class="card-title">المشتريات الشهرية</h2>
				<p class="card-subtitle">آخر 6 أشهر · شاملة الضريبة · مرّر على العمود للتفاصيل</p>
			</div>
			<div class="chart-total">
				<strong><Money halalas={spendingThisPeriod} rounded /></strong>
				<span class="muted small">إجمالي الفترة</span>
			</div>
		</div>
		<SpendingChart bars={data.monthlySpending} />
	</section>

	<section class="card">
		<h2 class="card-title">توزيع الإنفاق حسب القسم</h2>
		<p class="card-subtitle">آخر 6 أشهر · قبل الضريبة</p>
		{#if data.spendingByCategory.length === 0}
			<p class="empty-state">لا توجد مشتريات بعد.</p>
		{:else}
			<div class="share-bar" aria-hidden="true">
				{#each data.spendingByCategory as category (category.categorySlug)}
					<span style:flex-basis="{category.sharePercent}%" style:background={getCategoryTheme(category.categorySlug).dot}></span>
				{/each}
			</div>
			<ul class="category-list">
				{#each data.spendingByCategory as category (category.categorySlug)}
					<li>
						<span class="category-dot" style:background={getCategoryTheme(category.categorySlug).dot}></span>
						<span class="category-name">{category.categoryNameAr}</span>
						<Money halalas={category.subtotalHalalas} rounded />
						<span class="muted number category-share">{category.sharePercent}%</span>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="card">
		<div class="row-between card-heading">
			<h2 class="card-title">آخر الطلبات</h2>
			<a class="small" href="/portal/orders">كل الطلبات</a>
		</div>
		{#if data.recentOrders.length === 0}
			<p class="empty-state">لم تطلبوا بعد. <a href="/portal/catalog">ابدأوا من المتجر</a></p>
		{:else}
			<ul class="list">
				{#each data.recentOrders as order (order.id)}
					<li>
						<a href="/portal/orders/{order.id}" class="list-row">
							<span class="list-icon"><Icon name="orders" /></span>
							<span class="list-main">
								<strong class="number">{order.orderNumber}</strong>
								<span class="muted small">{formatNumericDate(order.createdAt)} · {order.itemCount} أصناف</span>
							</span>
							<span class="list-end">
								<Money halalas={order.totalHalalas} />
								<StatusBadge kind="order" status={order.status} />
							</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="card">
		<div class="row-between card-heading">
			<h2 class="card-title">فواتير تحتاج إجراء</h2>
			<a class="small" href="/portal/invoices">كل الفواتير</a>
		</div>
		{#if data.invoicesNeedingAction.length === 0}
			<p class="empty-state">لا توجد فواتير مستحقة. أحسنتم!</p>
		{:else}
			<ul class="list">
				{#each data.invoicesNeedingAction as invoice (invoice.id)}
					<li>
						<a href="/portal/invoices/{invoice.id}" class="list-row">
							<span class="list-icon list-icon-leaf"><Icon name="invoice" /></span>
							<span class="list-main">
								<strong class="number">{invoice.invoiceNumber}</strong>
								<span class="small" class:overdue-note={invoice.daysOverdue > 0} class:muted={invoice.daysOverdue === 0}>
									{invoice.daysOverdue > 0 ? `متأخرة ${invoice.daysOverdue} يوماً` : `تستحق ${formatArabicDate(invoice.dueDate)}`}
								</span>
							</span>
							<span class="list-end">
								<Money halalas={invoice.outstandingHalalas} />
								<StatusBadge kind="invoice" status={invoice.daysOverdue > 0 ? 'overdue' : invoice.status} />
							</span>
						</a>
					</li>
				{/each}
			</ul>
			{#if data.permissions.canPayInvoices}
				<a class="button button-primary button-block pay-all" href="/portal/pay?{data.invoicesNeedingAction.map((invoice) => `invoice=${invoice.id}`).join('&')}">
					سداد المعروض · <Money halalas={data.invoicesNeedingAction.reduce((sum, invoice) => sum + invoice.outstandingHalalas, 0)} />
				</a>
			{/if}
		{/if}
	</section>
</div>

{#if data.frequentlyOrderedProducts.length > 0}
	<section class="reorder-section">
		<div class="row-between card-heading">
			<div>
				<h2 class="card-title">إعادة الطلب بنقرة</h2>
				<p class="card-subtitle">الأصناف الأكثر طلباً لشركتكم</p>
			</div>
			<a class="small" href="/portal/catalog">تصفح المتجر</a>
		</div>
		<div class="grid reorder-grid">
			{#each data.frequentlyOrderedProducts as product (product.id)}
				<form method="POST" action="/portal/catalog?/addToCart" class="card card-interactive reorder-card">
					<ProductIllustration categorySlug={product.categorySlug} imageKey={product.imageKey} height={84} />
					<div class="stack reorder-text">
						<strong>{product.nameAr}</strong>
						<span class="muted small"><Money halalas={product.unitPriceHalalas} /> / {product.unitLabelAr}</span>
					</div>
					<input type="hidden" name="productId" value={product.id} />
					<input type="hidden" name="quantity" value="1" />
					<button class="button button-secondary button-small" aria-label="أضف {product.nameAr} للسلة"><Icon name="plus" size={16} /></button>
				</form>
			{/each}
		</div>
	</section>
{/if}

<style>
	.dashboard-top {
		display: grid;
		gap: 16px;
		grid-template-columns: 1.3fr 1fr;
		margin-bottom: 16px;
	}
	@media (max-width: 1100px) {
		.dashboard-top {
			grid-template-columns: 1fr;
		}
	}
	.kpi-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	.kpi-card {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		padding: 18px;
	}
	.kpi-label {
		font-size: 13px;
		color: var(--color-muted);
	}
	.kpi-value {
		font-size: 24px;
		font-weight: 800;
	}
	.kpi-danger {
		color: var(--color-danger);
	}
	.dashboard-grid {
		display: grid;
		gap: 16px;
		grid-template-columns: 1.6fr 1fr;
	}
	@media (max-width: 1100px) {
		.dashboard-grid {
			grid-template-columns: 1fr;
		}
	}
	.chart-card {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.chart-total {
		text-align: left;
		display: flex;
		flex-direction: column;
	}
	.chart-total strong {
		font-size: 22px;
	}
	.share-bar {
		display: flex;
		gap: 3px;
		height: 12px;
		margin: 18px 0;
		border-radius: 99px;
		overflow: hidden;
	}
	.share-bar span {
		transition: flex-basis 0.6s var(--ease-out);
	}
	.category-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.category-list li {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 14px;
	}
	.category-dot {
		width: 10px;
		height: 10px;
		border-radius: 3px;
		flex: none;
	}
	.category-name {
		flex: 1;
	}
	.category-share {
		width: 40px;
		text-align: left;
	}
	.card-heading {
		margin-bottom: 12px;
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.list-row {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 8px;
		border-radius: 12px;
		color: var(--color-ink);
		transition: background 0.15s;
	}
	.list-row:hover {
		background: var(--color-cream-50);
		color: var(--color-ink);
	}
	.list li + li {
		border-top: 1px solid var(--color-cream-200);
	}
	.list-icon {
		width: 38px;
		height: 38px;
		border-radius: 11px;
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-forest-100);
		color: var(--color-forest-800);
	}
	.list-icon-leaf {
		background: var(--color-leaf-100);
		color: var(--color-leaf-700);
	}
	.list-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		line-height: 1.4;
	}
	.list-end {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 4px;
		font-weight: 700;
		font-size: 14px;
	}
	.overdue-note {
		color: var(--color-danger);
		font-weight: 600;
	}
	.pay-all {
		margin-top: 14px;
	}
	.reorder-section {
		margin-top: 24px;
	}
	.reorder-grid {
		--grid-min: 260px;
	}
	.reorder-card {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px;
	}
	.reorder-card :global(.tile) {
		width: 84px;
		flex: none;
	}
	.reorder-text {
		--stack-gap: 2px;
		flex: 1;
		min-width: 0;
		font-size: 14px;
	}
</style>
