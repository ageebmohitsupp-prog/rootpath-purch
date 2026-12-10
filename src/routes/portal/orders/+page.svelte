<script lang="ts">
	import Money from '#lib/components/Money.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatNumericDate } from '#lib/shared/dates.ts';
	import { PAYMENT_METHOD_LABELS_AR } from '#lib/shared/statusLabels.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const filterTabs = [
		{ key: 'all', label: 'الكل' },
		{ key: 'pending_approval', label: 'بانتظار الموافقة' },
		{ key: 'in_progress', label: 'قيد التنفيذ' },
		{ key: 'delivered', label: 'تم التسليم' },
		{ key: 'closed', label: 'ملغاة / مرفوضة' }
	];
</script>

<svelte:head><title>الطلبات — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">الطلبات</h1>
		<p class="page-description">تابعوا كل طلب من الاعتماد حتى التسليم.</p>
	</div>
	<nav class="tabs" aria-label="تصفية الطلبات">
		{#each filterTabs as tab (tab.key)}
			<a class="tab" href={tab.key === 'all' ? '?' : `?status=${tab.key}`} aria-current={data.statusFilterKey === tab.key ? 'page' : undefined}>{tab.label}</a>
		{/each}
	</nav>
</div>

{#if data.orders.length === 0}
	<div class="card empty-state">لا توجد طلبات هنا.</div>
{:else}
	<div class="table-wrapper">
		<table class="data-table">
			<thead>
				<tr>
					<th>رقم الطلب</th>
					<th>التاريخ</th>
					<th>بواسطة</th>
					<th>الدفع</th>
					<th>الفاتورة</th>
					<th>الحالة</th>
					<th class="cell-amount">الإجمالي</th>
				</tr>
			</thead>
			<tbody>
				{#each data.orders as order (order.id)}
					<tr>
						<td><a href="/portal/orders/{order.id}" class="number"><strong>{order.orderNumber}</strong></a>{#if order.purchaseOrderReference}<br /><span class="muted small">PO {order.purchaseOrderReference}</span>{/if}</td>
						<td class="number">{formatNumericDate(order.createdAt)}</td>
						<td>{order.placedByName}</td>
						<td class="small">{PAYMENT_METHOD_LABELS_AR[order.paymentMethod]}</td>
						<td>{#if order.invoiceId}<a href="/portal/invoices/{order.invoiceId}" class="number">{order.invoiceNumber}</a>{:else}<span class="muted">—</span>{/if}</td>
						<td><StatusBadge kind="order" status={order.status} /></td>
						<td class="cell-amount"><strong><Money halalas={order.totalHalalas} /></strong></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
