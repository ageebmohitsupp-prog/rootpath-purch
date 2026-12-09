<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatDateTime } from '#lib/shared/dates.ts';
	import { ORDER_STATUS_PRESENTATION, PAYMENT_METHOD_LABELS_AR } from '#lib/shared/statusLabels.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const order = $derived(data.order);
</script>

<svelte:head><title>{order.orderNumber} — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<a href="/admin/orders" class="small">← الطلبات</a>
		<h1 class="page-title number">{order.orderNumber}</h1>
		<p class="page-description"><span class="number">{formatDateTime(order.createdAt)}</span> · {order.placedByName} · {PAYMENT_METHOD_LABELS_AR[order.paymentMethod]}</p>
	</div>
	<div class="row">
		<StatusBadge kind="order" status={order.status} />
		{#if order.invoiceId}<a class="button button-secondary" href="/admin/invoices/{order.invoiceId}"><Icon name="invoice" />{order.invoiceNumber}</a>{/if}
		{#each data.nextStatuses as nextStatus (nextStatus)}
			<form method="POST" action="?/updateStatus" use:enhance>
				<button class="button button-primary" name="nextStatus" value={nextStatus}><Icon name="truck" />نقل إلى: {ORDER_STATUS_PRESENTATION[nextStatus].labelAr}</button>
			</form>
		{/each}
	</div>
</div>

{#if form && 'statusError' in form && form.statusError}<p class="alert alert-error">{form.statusError}</p>{/if}

<div class="card delivery"><strong>عنوان التسليم:</strong> {order.deliveryAddress}{#if order.purchaseOrderReference} · PO <span class="number">{order.purchaseOrderReference}</span>{/if}{#if order.notes} · {order.notes}{/if}</div>

<div class="table-wrapper">
	<table class="data-table">
		<thead><tr><th>الصنف</th><th>SKU</th><th>الكمية</th><th class="cell-amount">الإجمالي قبل الضريبة</th></tr></thead>
		<tbody>
			{#each order.lines as line (line.id)}
				<tr><td>{line.productNameSnapshot} <span class="muted small">({line.unitLabelSnapshot})</span></td><td class="number">{line.skuSnapshot}</td><td class="number">{line.quantity}</td><td class="cell-amount"><Money halalas={line.lineSubtotalHalalas} /></td></tr>
			{/each}
		</tbody>
		<tfoot><tr><td colspan="3">الإجمالي شامل الضريبة</td><td class="cell-amount"><Money halalas={order.totalHalalas} /></td></tr></tfoot>
	</table>
</div>

<style>
	.delivery {
		margin-bottom: 16px;
		padding: 16px 20px;
	}
</style>
