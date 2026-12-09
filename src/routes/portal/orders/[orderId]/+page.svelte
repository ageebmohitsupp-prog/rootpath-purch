<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { formatDateTime } from '#lib/shared/dates.ts';
	import { ORDER_PROGRESS_STEPS, PAYMENT_METHOD_LABELS_AR } from '#lib/shared/statusLabels.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const order = $derived(data.order);

	const progressIndex = $derived(ORDER_PROGRESS_STEPS.findIndex((step) => step.status === order.status));
	const isInFulfilment = $derived(progressIndex >= 0);
</script>

<svelte:head><title>الطلب {order.orderNumber} — Rootpath</title></svelte:head>

{#if data.justPlaced}
	<div class="alert alert-success placed-banner animate-rise" role="status">
		<Icon name="check" size={20} strokeWidth={2.6} />
		<div>
			<strong>{order.status === 'pending_approval' ? 'أُرسل الطلب للموافقة' : 'تم تأكيد طلبكم'}</strong>
			<p>
				{order.status === 'pending_approval'
					? 'سيصل إشعار للمدير المالي لاعتماد الطلب، ثم تصدر الفاتورة تلقائياً.'
					: 'أصدرنا الفاتورة الضريبية، وسيتواصل معكم فريق التوصيل.'}
			</p>
		</div>
	</div>
{/if}

<div class="page-header">
	<div>
		<a href="/portal/orders" class="small">← كل الطلبات</a>
		<h1 class="page-title number">{order.orderNumber}</h1>
		<p class="page-description">بتاريخ <span class="number">{formatDateTime(order.createdAt)}</span> · بواسطة {order.placedByName}</p>
	</div>
	<div class="row">
		<StatusBadge kind="order" status={order.status} />
		{#if order.invoiceId}<a class="button button-secondary" href="/portal/invoices/{order.invoiceId}"><Icon name="invoice" />الفاتورة {order.invoiceNumber}</a>{/if}
		{#if order.status === 'awaiting_payment'}<a class="button button-primary" href="/portal/pay?order={order.id}"><Icon name="card" />ادفع الآن</a>{/if}
	</div>
</div>

{#if form && 'actionError' in form && form.actionError}<p class="alert alert-error" role="alert">{form.actionError}</p>{/if}

{#if data.canDecide}
	<section class="card approval-card">
		<div>
			<h2 class="card-title">هذا الطلب ينتظر موافقتكم</h2>
			<p class="muted">تجاوزت قيمته حد الموافقة المحدد لشركتكم. عند الاعتماد تصدر الفاتورة ويُخصم من الائتمان.</p>
		</div>
		<form method="POST" action="?/decide" class="row" use:enhance>
			<button class="button button-danger" name="decision" value="reject">رفض</button>
			<button class="button button-primary" name="decision" value="approve"><Icon name="check" />اعتماد كمدير مالي</button>
		</form>
	</section>
{/if}

{#if isInFulfilment}
	<ol class="card progress-track" aria-label="مراحل الطلب">
		{#each ORDER_PROGRESS_STEPS as step, stepIndex (step.status)}
			<li class:done={stepIndex <= progressIndex} class:current={stepIndex === progressIndex}>
				<span class="progress-dot">{#if stepIndex < progressIndex}<Icon name="check" size={14} strokeWidth={3} />{:else}<span class="number">{stepIndex + 1}</span>{/if}</span>
				<span>{step.labelAr}</span>
			</li>
		{/each}
	</ol>
{/if}

<div class="order-layout">
	<div class="table-wrapper">
		<table class="data-table">
			<thead>
				<tr><th>الصنف</th><th>الكمية</th><th class="cell-amount">سعر الوحدة</th><th class="cell-amount">الإجمالي</th></tr>
			</thead>
			<tbody>
				{#each order.lines as line (line.id)}
					<tr>
						<td><strong>{line.productNameSnapshot}</strong><br /><span class="muted small"><span class="number">{line.skuSnapshot}</span> · {line.unitLabelSnapshot}</span></td>
						<td class="number">{line.quantity}</td>
						<td class="cell-amount"><Money halalas={line.unitPriceHalalas} /></td>
						<td class="cell-amount"><Money halalas={line.lineSubtotalHalalas} /></td>
					</tr>
				{/each}
			</tbody>
			<tfoot>
				<tr><td colspan="3">المجموع قبل الضريبة</td><td class="cell-amount"><Money halalas={order.subtotalHalalas} /></td></tr>
				<tr><td colspan="3">ضريبة القيمة المضافة 15٪</td><td class="cell-amount"><Money halalas={order.vatHalalas} /></td></tr>
				<tr><td colspan="3">الإجمالي</td><td class="cell-amount"><Money halalas={order.totalHalalas} /></td></tr>
			</tfoot>
		</table>
	</div>

	<aside class="card stack order-meta">
		<h2 class="card-title">تفاصيل التسليم</h2>
		<dl>
			<dt>العنوان</dt><dd>{order.deliveryAddress}</dd>
			<dt>طريقة الدفع</dt><dd>{PAYMENT_METHOD_LABELS_AR[order.paymentMethod]}</dd>
			{#if order.purchaseOrderReference}<dt>أمر الشراء</dt><dd class="number">{order.purchaseOrderReference}</dd>{/if}
			{#if order.notes}<dt>ملاحظات</dt><dd>{order.notes}</dd>{/if}
		</dl>
		{#if data.canCancel}
			<form method="POST" action="?/cancel" use:enhance>
				<button class="button button-danger button-block">إلغاء الطلب</button>
			</form>
		{/if}
	</aside>
</div>

<style>
	.placed-banner {
		margin-bottom: 20px;
	}
	.approval-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		flex-wrap: wrap;
		margin-bottom: 16px;
		border-color: #fed7aa;
		background: var(--color-warning-bg);
	}
	.progress-track {
		list-style: none;
		display: flex;
		gap: 8px;
		margin: 0 0 16px;
		padding: 18px 22px;
	}
	.progress-track li {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 10px;
		color: var(--color-muted);
		font-weight: 600;
		font-size: 14px;
	}
	.progress-track li + li::before {
		content: '';
		flex: 0 0 40px;
		height: 2px;
		background: var(--color-cream-300);
	}
	.progress-track li.done {
		color: var(--color-forest-800);
	}
	.progress-track li.done + li.done::before {
		background: var(--color-forest-700);
	}
	.progress-dot {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-cream-200);
		font-size: 13px;
	}
	.done .progress-dot {
		background: var(--color-forest-700);
		color: var(--color-white);
	}
	.current .progress-dot {
		box-shadow: 0 0 0 5px var(--color-forest-100);
	}
	.order-layout {
		display: grid;
		gap: 16px;
		grid-template-columns: 1fr 320px;
		align-items: start;
	}
	@media (max-width: 1000px) {
		.order-layout {
			grid-template-columns: 1fr;
		}
	}
	.order-meta dl {
		margin: 0;
	}
	.order-meta dt {
		font-size: 12.5px;
		color: var(--color-muted);
		margin-top: 10px;
	}
	.order-meta dd {
		margin: 2px 0 0;
		font-weight: 600;
	}
</style>
