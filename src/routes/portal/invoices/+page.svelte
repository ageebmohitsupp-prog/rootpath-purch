<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatNumericDate } from '#lib/shared/dates.ts';
	import { PAYMENT_METHOD_LABELS_AR } from '#lib/shared/statusLabels.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let selectedInvoiceIds = $state<string[]>([]);

	const payableInvoices = $derived(data.invoices.filter((invoice) => invoice.outstandingHalalas > 0));
	const selectedTotal = $derived(
		data.invoices.filter((invoice) => selectedInvoiceIds.includes(invoice.id)).reduce((sum, invoice) => sum + invoice.outstandingHalalas, 0)
	);
	const allSelected = $derived(payableInvoices.length > 0 && selectedInvoiceIds.length === payableInvoices.length);

	function toggleAll(): void {
		selectedInvoiceIds = allSelected ? [] : payableInvoices.map((invoice) => invoice.id);
	}

	const agingBuckets = $derived([
		{ label: 'غير مستحقة بعد', halalas: data.aging.notYetDueHalalas, tone: 'brand' },
		{ label: 'متأخرة 1–30 يوماً', halalas: data.aging.overdue1To30Halalas, tone: 'warning' },
		{ label: 'متأخرة 31–60 يوماً', halalas: data.aging.overdue31To60Halalas, tone: 'leaf' },
		{ label: 'متأخرة +60 يوماً', halalas: data.aging.overdueOver60Halalas, tone: 'danger' }
	]);

	const filterTabs = [
		{ key: 'open', label: 'مستحقة' },
		{ key: 'overdue', label: 'متأخرة' },
		{ key: 'paid', label: 'مدفوعة' },
		{ key: 'all', label: 'الكل' }
	];

	const paymentNotices: Record<string, { tone: string; text: string }> = {
		completed: { tone: 'success', text: 'تم استلام دفعتكم بنجاح وتحديث الفواتير وكشف الحساب.' },
		submitted: { tone: 'info', text: 'استلمنا إيصال التحويل، وسيُعتمد خلال يوم عمل. ستتحدث حالة الفواتير بعد الاعتماد.' },
		failed: { tone: 'error', text: 'لم تكتمل عملية الدفع. لم يُخصم أي مبلغ، ويمكنكم المحاولة مجدداً.' },
		pending: { tone: 'warning', text: 'عملية الدفع قيد المعالجة لدى البنك. ستتحدث الحالة تلقائياً خلال دقائق.' }
	};
	const paymentNotice = $derived(data.paymentNotice ? paymentNotices[data.paymentNotice] : null);
</script>

<svelte:head><title>الفواتير والسداد — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">الفواتير والسداد</h1>
		<p class="page-description">ادفعوا إلكترونياً فوراً، أو حوّلوا لحساب الشركة وارفعوا الإيصال لاعتماده.</p>
	</div>
	<nav class="tabs" aria-label="تصفية الفواتير">
		{#each filterTabs as tab (tab.key)}
			<a class="tab" href="?filter={tab.key}" aria-current={data.filter === tab.key ? 'page' : undefined}>{tab.label}</a>
		{/each}
	</nav>
</div>

{#if paymentNotice}<p class="alert alert-{paymentNotice.tone} notice" role="status">{paymentNotice.text}</p>{/if}

<section class="card aging-card">
	<div class="row-between">
		<h2 class="card-title">أعمار المستحقات</h2>
		<span class="muted">إجمالي المستحق <strong class="total-outstanding"><Money halalas={data.aging.totalOutstandingHalalas} /></strong></span>
	</div>
	<div class="aging-grid">
		{#each agingBuckets as bucket (bucket.label)}
			<div class="aging-bucket aging-{bucket.tone}">
				<span class="small">{bucket.label}</span>
				<strong><Money halalas={bucket.halalas} rounded /></strong>
			</div>
		{/each}
	</div>
</section>

<form method="GET" action="/portal/pay">
	{#if data.permissions.canPayInvoices && selectedInvoiceIds.length > 0}
		<div class="selection-bar animate-rise">
			<span>تم تحديد <strong class="number">{selectedInvoiceIds.length}</strong> فواتير · <strong><Money halalas={selectedTotal} /></strong></span>
			<div class="row">
				<button type="button" class="button button-ghost button-small selection-cancel" onclick={() => (selectedInvoiceIds = [])}>إلغاء</button>
				<button class="button button-accent"><Icon name="card" />سداد المحدد</button>
			</div>
		</div>
	{/if}

	{#if data.invoices.length === 0}
		<div class="card empty-state">لا توجد فواتير في هذا التصنيف.</div>
	{:else}
		<div class="table-wrapper">
			<table class="data-table">
				<thead>
					<tr>
						{#if data.permissions.canPayInvoices}<th><input type="checkbox" checked={allSelected} onchange={toggleAll} aria-label="تحديد كل المستحقة" /></th>{/if}
						<th>الفاتورة</th>
						<th>الإصدار</th>
						<th>الاستحقاق</th>
						<th>الحالة</th>
						<th class="cell-amount">الإجمالي</th>
						<th class="cell-amount">المتبقي</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.invoices as invoice (invoice.id)}
						<tr>
							{#if data.permissions.canPayInvoices}
								<td>
									{#if invoice.outstandingHalalas > 0}
										<input type="checkbox" name="invoice" value={invoice.id} bind:group={selectedInvoiceIds} aria-label="تحديد {invoice.invoiceNumber}" />
									{/if}
								</td>
							{/if}
							<td><a href="/portal/invoices/{invoice.id}" class="number"><strong>{invoice.invoiceNumber}</strong></a><br /><span class="muted small">طلب <span class="number">{invoice.orderNumber}</span></span></td>
							<td class="number">{formatNumericDate(invoice.issuedAt)}</td>
							<td>
								<span class="number">{invoice.dueDate.replaceAll('-', '/')}</span>
								{#if invoice.daysOverdue > 0}<br /><span class="small overdue">متأخرة {invoice.daysOverdue} يوماً</span>{/if}
							</td>
							<td>
								{#if invoice.hasPendingBankTransfer}<span class="badge badge-info">تحويل قيد الاعتماد</span>{:else}<StatusBadge kind="invoice" status={invoice.daysOverdue > 0 ? 'overdue' : invoice.status} />{/if}
							</td>
							<td class="cell-amount"><Money halalas={invoice.totalHalalas} /></td>
							<td class="cell-amount"><strong><Money halalas={invoice.outstandingHalalas} /></strong></td>
							<td>
								<div class="row row-actions">
									<a class="button button-secondary button-small" href="/portal/invoices/{invoice.id}">عرض</a>
									{#if data.permissions.canPayInvoices && invoice.outstandingHalalas > 0 && !invoice.hasPendingBankTransfer}
										<a class="button button-primary button-small" href="/portal/pay?invoice={invoice.id}">ادفع</a>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</form>

{#if data.recentPayments.length > 0}
	<section class="card payments-card">
		<h2 class="card-title">آخر المدفوعات</h2>
		<ul class="payment-list">
			{#each data.recentPayments as payment (payment.id)}
				<li>
					<span class="number"><strong>{payment.paymentNumber}</strong></span>
					<span class="muted small">{PAYMENT_METHOD_LABELS_AR[payment.method]} · <span class="number">{formatNumericDate(payment.createdAt)}</span></span>
					<StatusBadge kind="payment" status={payment.status} />
					{#if payment.rejectionReason}<span class="small overdue">{payment.rejectionReason}</span>{/if}
					<strong class="payment-amount"><Money halalas={payment.amountHalalas} /></strong>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.notice {
		margin-bottom: 16px;
	}
	.aging-card {
		margin-bottom: 16px;
	}
	.total-outstanding {
		color: var(--color-ink);
		font-size: 18px;
	}
	.aging-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		gap: 12px;
		margin-top: 14px;
	}
	.aging-bucket {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 14px;
		border-radius: var(--radius-medium);
		border-inline-start: 4px solid;
		background: var(--color-cream-50);
	}
	.aging-bucket strong {
		font-size: 19px;
	}
	.aging-brand {
		border-color: var(--color-forest-700);
	}
	.aging-warning {
		border-color: #f59e0b;
	}
	.aging-leaf {
		border-color: var(--color-leaf-500);
	}
	.aging-danger {
		border-color: var(--color-danger);
	}
	.selection-bar {
		position: sticky;
		top: 76px;
		z-index: 5;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		margin-bottom: 12px;
		padding: 12px 16px;
		border-radius: var(--radius-medium);
		background: var(--color-forest-800);
		color: var(--color-white);
		box-shadow: var(--shadow-raised);
	}
	.selection-cancel {
		color: #d3e6dc;
	}
	.overdue {
		color: var(--color-danger);
		font-weight: 600;
	}
	.row-actions {
		--row-gap: 6px;
		flex-wrap: nowrap;
	}
	.payments-card {
		margin-top: 16px;
	}
	.payment-list {
		list-style: none;
		margin: 10px 0 0;
		padding: 0;
	}
	.payment-list li {
		display: flex;
		align-items: center;
		gap: 12px;
		flex-wrap: wrap;
		padding: 10px 0;
		border-top: 1px solid var(--color-cream-200);
	}
	.payment-amount {
		margin-inline-start: auto;
	}
</style>
