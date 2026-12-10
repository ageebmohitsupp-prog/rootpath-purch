<script lang="ts">
	import Money from '#lib/components/Money.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatNumericDate } from '#lib/shared/dates.ts';
	import { PAYMENT_METHOD_LABELS_AR } from '#lib/shared/statusLabels.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const filters = [
		{ key: 'to_fulfil', label: 'للتجهيز والتوصيل' },
		{ key: 'pending', label: 'بانتظار موافقة/دفع' },
		{ key: 'delivered', label: 'تم التسليم' },
		{ key: 'all', label: 'الكل' }
	];
</script>

<svelte:head><title>الطلبات — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<h1 class="page-title">الطلبات والتوصيل</h1>
	<nav class="tabs">
		{#each filters as filter (filter.key)}<a class="tab" href="?filter={filter.key}" aria-current={data.filter === filter.key ? 'page' : undefined}>{filter.label}</a>{/each}
	</nav>
</div>

<div class="table-wrapper">
	<table class="data-table">
		<thead><tr><th>الطلب</th><th>الشركة</th><th>التاريخ</th><th>الدفع</th><th>الفاتورة</th><th>الحالة</th><th class="cell-amount">الإجمالي</th></tr></thead>
		<tbody>
			{#each data.orders as order (order.id)}
				<tr>
					<td><a href="/admin/orders/{order.id}" class="number"><strong>{order.orderNumber}</strong></a></td>
					<td>{order.companyName}</td>
					<td class="number">{formatNumericDate(order.createdAt)}</td>
					<td class="small">{PAYMENT_METHOD_LABELS_AR[order.paymentMethod]}</td>
					<td>{#if order.invoiceId}<a href="/admin/invoices/{order.invoiceId}" class="number">{order.invoiceNumber}</a>{:else}—{/if}</td>
					<td><StatusBadge kind="order" status={order.status} /></td>
					<td class="cell-amount"><Money halalas={order.totalHalalas} /></td>
				</tr>
			{:else}
				<tr><td colspan="7" class="empty-state">لا توجد طلبات هنا.</td></tr>
			{/each}
		</tbody>
	</table>
</div>
