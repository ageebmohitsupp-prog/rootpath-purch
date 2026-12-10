<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import ProductIllustration from '#lib/components/ProductIllustration.svelte';
	import { formatHalalasRounded } from '#lib/shared/money.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const submittedValues = $derived<Record<string, string | null>>(form && 'submittedValues' in form ? (form.submittedValues ?? {}) : {});
	const fieldErrors = $derived<Record<string, string>>(form && 'fieldErrors' in form ? (form.fieldErrors ?? {}) : {});

	let selectedPaymentMethod = $state<'on_account' | 'pay_now'>('on_account');
	let isPlacingOrder = $state(false);

	const orderTotal = $derived(data.cart.totals.totalHalalas);
	const availableCredit = $derived(data.credit.availableHalalas);
	const exceedsCredit = $derived(selectedPaymentMethod === 'on_account' && orderTotal > availableCredit);
	const needsApproval = $derived(
		!data.placerCanApprove && data.approvalThresholdHalalas !== null && orderTotal > data.approvalThresholdHalalas
	);
	const limit = $derived(Math.max(1, data.credit.creditLimitHalalas));
	const usedShare = $derived(Math.min(100, (data.credit.usedHalalas / limit) * 100));
	const orderShare = $derived(Math.min(100 - usedShare, (orderTotal / limit) * 100));

	const submitLabel = $derived(
		needsApproval ? 'إرسال الطلب للموافقة' : selectedPaymentMethod === 'pay_now' ? 'متابعة إلى الدفع' : 'تأكيد الطلب على الحساب'
	);
</script>

<svelte:head><title>السلة وإتمام الطلب — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">إتمام الطلب</h1>
		<p class="page-description">راجعوا السلة، وحددوا التسليم وطريقة الدفع.</p>
	</div>
	<a class="button button-secondary" href="/portal/catalog"><Icon name="store" />متابعة التسوق</a>
</div>

{#if data.cart.lines.length === 0}
	<div class="card empty-state stack">
		<p>السلة فارغة.</p>
		<a class="button button-primary" href="/portal/catalog">تصفح المتجر</a>
	</div>
{:else}
	<div class="checkout-layout">
		<div class="stack">
			<section class="card">
				<h2 class="card-title">السلة <span class="muted number">({data.cart.totalQuantity})</span></h2>
				{#if form && 'cartError' in form && form.cartError}<p class="alert alert-error">{form.cartError}</p>{/if}
				<ul class="cart-lines">
					{#each data.cart.lines as line (line.productId)}
						<li class="cart-line">
							<div class="cart-thumb"><ProductIllustration categorySlug={line.categorySlug} imageKey={line.imageKey} height={64} /></div>
							<div class="cart-line-info">
								<strong>{line.nameAr}</strong>
								<span class="muted small"><span class="number">{line.sku}</span> · <Money halalas={line.unitPriceHalalas} /> / {line.unitLabelAr}</span>
							</div>
							<form method="POST" action="?/updateQuantity" use:enhance={() => async ({ update }) => update({ reset: false })} class="quantity-form">
								<input type="hidden" name="productId" value={line.productId} />
								<input class="input quantity-input number" type="number" name="quantity" min="1" max="10000" value={line.quantity} aria-label="الكمية" onchange={(event) => event.currentTarget.form?.requestSubmit()} />
								<noscript><button class="button button-small button-secondary">تحديث</button></noscript>
							</form>
							<strong class="line-total"><Money halalas={line.lineSubtotalHalalas} /></strong>
							<form method="POST" action="?/removeItem" use:enhance>
								<input type="hidden" name="productId" value={line.productId} />
								<button class="button button-ghost button-small" aria-label="حذف {line.nameAr}"><Icon name="trash" size={16} /></button>
							</form>
						</li>
					{/each}
				</ul>
			</section>

			<form
				id="checkout-form"
				method="POST"
				action="?/placeOrder"
				class="card stack"
				use:enhance={() => {
					isPlacingOrder = true;
					return async ({ update }) => {
						await update({ reset: false });
						isPlacingOrder = false;
					};
				}}
			>
				<h2 class="card-title">التسليم والدفع</h2>
				<label class="field">
					<span class="field-label">عنوان التسليم</span>
					<textarea class="input" name="deliveryAddress" rows="2" maxlength="300" required aria-invalid={fieldErrors.deliveryAddress ? 'true' : undefined}>{submittedValues.deliveryAddress ?? data.defaultDeliveryAddress}</textarea>
					{#if fieldErrors.deliveryAddress}<span class="field-error">{fieldErrors.deliveryAddress}</span>{/if}
				</label>
				<div class="form-grid">
					<label class="field">
						<span class="field-label">رقم أمر الشراء (PO) — اختياري</span>
						<input class="input" name="purchaseOrderReference" maxlength="60" value={submittedValues.purchaseOrderReference ?? ''} />
					</label>
					<label class="field">
						<span class="field-label">ملاحظات للتسليم — اختياري</span>
						<input class="input" name="notes" maxlength="500" value={submittedValues.notes ?? ''} />
					</label>
				</div>

				<fieldset class="payment-methods">
					<legend class="field-label">طريقة الدفع</legend>
					<label class="choice-card">
						<input type="radio" name="paymentMethod" value="on_account" bind:group={selectedPaymentMethod} />
						<span class="stack choice-text">
							<strong>على الحساب (آجل {data.credit.paymentTermDays} يوماً)</strong>
							<span class="muted small">يُخصم من الائتمان المتاح: <Money halalas={availableCredit} /></span>
						</span>
					</label>
					<label class="choice-card">
						<input type="radio" name="paymentMethod" value="pay_now" bind:group={selectedPaymentMethod} />
						<span class="stack choice-text">
							<strong>دفع فوري</strong>
							<span class="muted small">مدى · فيزا · ماستركارد · Apple Pay · أو تحويل بنكي</span>
						</span>
					</label>
				</fieldset>
			</form>
		</div>

		<aside class="card stack summary">
			<h2 class="card-title">ملخص الطلب</h2>
			<dl class="totals">
				<div><dt>المجموع قبل الضريبة</dt><dd><Money halalas={data.cart.totals.subtotalHalalas} /></dd></div>
				<div><dt>ضريبة القيمة المضافة 15٪</dt><dd><Money halalas={data.cart.totals.vatHalalas} /></dd></div>
				<div><dt>التوصيل</dt><dd class="free">مجاني</dd></div>
				<div class="grand-total"><dt>الإجمالي</dt><dd><Money halalas={orderTotal} /></dd></div>
			</dl>

			{#if selectedPaymentMethod === 'on_account'}
				<div class="credit-impact">
					<div class="row-between small"><span class="field-label">أثر الطلب على الائتمان</span><span class="muted number">{Math.round((orderTotal / limit) * 100)}% من الحد</span></div>
					<div class="impact-bar" aria-hidden="true">
						<span class="impact-used" style:width="{usedShare}%"></span>
						<span class="impact-order" class:impact-over={exceedsCredit} style:width="{exceedsCredit ? 100 - usedShare : orderShare}%"></span>
					</div>
					<div class="row small impact-legend">
						<span><i class="legend-used"></i>مستخدم</span>
						<span><i class="legend-order"></i>هذا الطلب</span>
					</div>
					<div class="row-between small"><span class="muted">المتاح بعد الطلب</span><strong class="number">{formatHalalasRounded(Math.max(0, availableCredit - orderTotal))} ر.س</strong></div>
				</div>
			{/if}

			{#if needsApproval}
				<p class="alert alert-warning small">الطلبات فوق <Money halalas={data.approvalThresholdHalalas ?? 0} rounded /> تُرسل لموافقة المدير المالي قبل التنفيذ.</p>
			{/if}
			{#if exceedsCredit}
				<p class="alert alert-error small">قيمة الطلب تتجاوز الائتمان المتاح. سدّدوا جزءاً من المستحقات أو اختاروا الدفع الفوري.</p>
			{/if}
			{#if form && 'orderError' in form && form.orderError}
				<p class="alert alert-error small" role="alert">{form.orderError}</p>
			{/if}

			<button form="checkout-form" class="button button-primary button-large button-block" disabled={exceedsCredit || isPlacingOrder}>
				{isPlacingOrder ? 'جارٍ إرسال الطلب…' : submitLabel}
			</button>
			<p class="muted small zatca-note"><Icon name="shield" size={14} />تصدر فاتورة ضريبية إلكترونية متوافقة مع متطلبات زاتكا تلقائياً</p>
		</aside>
	</div>
{/if}

<style>
	.checkout-layout {
		display: grid;
		gap: 16px;
		grid-template-columns: 1fr 360px;
		align-items: start;
	}
	@media (max-width: 1000px) {
		.checkout-layout {
			grid-template-columns: 1fr;
		}
	}
	.cart-lines {
		list-style: none;
		margin: 12px 0 0;
		padding: 0;
	}
	.cart-line {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 12px 0;
		border-top: 1px solid var(--color-cream-200);
	}
	.cart-thumb {
		width: 64px;
		flex: none;
	}
	.cart-line-info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.quantity-input {
		width: 84px;
		height: 40px;
		text-align: center;
	}
	.line-total {
		min-width: 110px;
		text-align: left;
	}
	.payment-methods {
		border: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
	}
	.payment-methods legend {
		margin-bottom: 8px;
	}
	.choice-text {
		--stack-gap: 2px;
	}
	.summary {
		position: sticky;
		top: 84px;
	}
	.totals {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.totals div {
		display: flex;
		justify-content: space-between;
		font-size: 14px;
	}
	.totals dt {
		color: var(--color-muted);
	}
	.totals dd {
		margin: 0;
		font-weight: 600;
	}
	.free {
		color: var(--color-success);
	}
	.grand-total {
		padding-top: 12px;
		border-top: 1px dashed var(--color-cream-400);
		font-size: 18px !important;
	}
	.grand-total dt {
		color: var(--color-ink) !important;
		font-weight: 700;
	}
	.grand-total dd {
		font-weight: 800 !important;
	}
	.credit-impact {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 14px;
		border-radius: var(--radius-medium);
		background: var(--color-cream-50);
		border: 1px solid var(--color-cream-300);
	}
	.impact-bar {
		display: flex;
		height: 10px;
		border-radius: 99px;
		overflow: hidden;
		background: var(--color-cream-200);
	}
	.impact-used {
		background: var(--color-forest-700);
	}
	.impact-order {
		background: var(--color-leaf-500);
		transition: width 0.4s var(--ease-out);
	}
	.impact-over {
		background: var(--color-danger);
	}
	.impact-legend {
		--row-gap: 14px;
		color: var(--color-muted);
	}
	.impact-legend i {
		display: inline-block;
		width: 8px;
		height: 8px;
		border-radius: 2px;
		margin-inline-end: 6px;
	}
	.legend-used {
		background: var(--color-forest-700);
	}
	.legend-order {
		background: var(--color-leaf-500);
	}
	.zatca-note {
		display: flex;
		gap: 6px;
		align-items: center;
		justify-content: center;
		text-align: center;
	}
</style>
