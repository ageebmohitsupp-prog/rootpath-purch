<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import { formatArabicDate } from '#lib/shared/dates.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let selectedMethod = $state<'card' | 'transfer'>('card');
	let selectedFileName = $state('');
	let isSubmitting = $state(false);
	let ibanCopied = $state(false);

	$effect(() => {
		if (!data.isOnlinePaymentEnabled) selectedMethod = 'transfer';
	});

	async function copyIban(): Promise<void> {
		await navigator.clipboard.writeText(data.bankTransferDetails.iban);
		ibanCopied = true;
		setTimeout(() => (ibanCopied = false), 2000);
	}

	/** Keep the invoice/order selection in the query string when posting the form. */
	const actionUrl = (actionName: string) => `${page.url.search}&/${actionName}`;

	const submitEnhancement = () => {
		isSubmitting = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			isSubmitting = false;
		};
	};
</script>

<svelte:head><title>السداد — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<a href="/portal/invoices" class="small">← الفواتير</a>
		<h1 class="page-title">السداد</h1>
		<p class="page-description">
			{data.preview.purpose === 'order_prepayment' ? `دفع الطلب ${data.preview.orderNumber}` : `سداد ${data.preview.invoices.length} فاتورة`}
		</p>
	</div>
</div>

<div class="pay-layout">
	<div class="stack">
		<div class="method-tabs" role="tablist">
			<button type="button" role="tab" class="method-tab" aria-selected={selectedMethod === 'card'} disabled={!data.isOnlinePaymentEnabled} onclick={() => (selectedMethod = 'card')}>
				<Icon name="card" size={22} />
				<span><strong>دفع إلكتروني</strong><span class="small muted">مدى · فيزا · ماستركارد · Apple Pay</span></span>
			</button>
			<button type="button" role="tab" class="method-tab" aria-selected={selectedMethod === 'transfer'} onclick={() => (selectedMethod = 'transfer')}>
				<Icon name="bank" size={22} />
				<span><strong>تحويل بنكي</strong><span class="small muted">ارفعوا الإيصال ونعتمده خلال يوم عمل</span></span>
			</button>
		</div>

		{#if selectedMethod === 'card'}
			<form method="POST" action={actionUrl('payOnline')} class="card stack" use:enhance={submitEnhancement}>
				<h2 class="card-title">الدفع عبر بوابة آمنة</h2>
				<p class="muted">ستنتقلون إلى صفحة الدفع الآمنة لدى ميسّر (Moyasar) لإدخال بيانات البطاقة مع التحقق 3-D Secure. لا تمر بيانات البطاقة على خوادمنا إطلاقاً.</p>
				{#if form && 'paymentError' in form && form.paymentError}<p class="alert alert-error" role="alert">{form.paymentError}</p>{/if}
				<button class="button button-primary button-large" disabled={isSubmitting}>
					<Icon name="shield" />{isSubmitting ? 'جارٍ التحويل لبوابة الدفع…' : 'ادفع'} <Money halalas={data.preview.amountHalalas} />
				</button>
			</form>
		{:else}
			<form method="POST" action={actionUrl('submitBankTransfer')} enctype="multipart/form-data" class="card stack" use:enhance={submitEnhancement}>
				<h2 class="card-title">حوّلوا المبلغ إلى حساب الشركة</h2>
				<dl class="bank-details">
					<div><dt>البنك</dt><dd>{data.bankTransferDetails.bankName}</dd></div>
					<div><dt>المستفيد</dt><dd>{data.bankTransferDetails.accountHolder}</dd></div>
					<div class="iban-row">
						<dt>الآيبان</dt>
						<dd class="number">{data.bankTransferDetails.iban}</dd>
						<button type="button" class="button button-secondary button-small" onclick={copyIban}>{ibanCopied ? 'تم النسخ' : 'نسخ'}</button>
					</div>
					<div><dt>المبلغ</dt><dd><strong><Money halalas={data.preview.amountHalalas} /></strong></dd></div>
				</dl>

				<label class="field">
					<span class="field-label">رقم مرجع التحويل</span>
					<input class="input input-ltr" name="bankTransferReference" maxlength="80" required autocomplete="off" />
				</label>

				<label class="upload-zone">
					<input type="file" name="receipt" accept="application/pdf,image/png,image/jpeg,image/webp" required onchange={(event) => (selectedFileName = event.currentTarget.files?.[0]?.name ?? '')} />
					<Icon name="upload" size={24} />
					<strong>{selectedFileName || 'اختاروا ملف الإيصال'}</strong>
					<span class="muted small">PDF أو صورة، حتى {data.maxReceiptSizeMegabytes} ميجابايت</span>
				</label>

				{#if form && 'transferError' in form && form.transferError}<p class="alert alert-error" role="alert">{form.transferError}</p>{/if}
				<button class="button button-primary button-large" disabled={isSubmitting}>{isSubmitting ? 'جارٍ الرفع…' : 'إرسال الإيصال للاعتماد'}</button>
			</form>
		{/if}
	</div>

	<aside class="card stack">
		<h2 class="card-title">ملخص السداد</h2>
		{#if data.preview.invoices.length > 0}
			<ul class="summary-list">
				{#each data.preview.invoices as invoice (invoice.id)}
					<li>
						<span><strong class="number">{invoice.invoiceNumber}</strong><br /><span class="muted small">تستحق {formatArabicDate(invoice.dueDate)}</span></span>
						<Money halalas={invoice.amountHalalas} />
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted">الطلب <span class="number">{data.preview.orderNumber}</span> — تصدر الفاتورة الضريبية فور اكتمال الدفع.</p>
		{/if}
		<div class="row-between summary-total">
			<span>الإجمالي</span>
			<strong><Money halalas={data.preview.amountHalalas} /></strong>
		</div>
	</aside>
</div>

<style>
	.pay-layout {
		display: grid;
		gap: 16px;
		grid-template-columns: 1fr 340px;
		align-items: start;
	}
	@media (max-width: 1000px) {
		.pay-layout {
			grid-template-columns: 1fr;
		}
	}
	.method-tabs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.method-tab {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 16px;
		text-align: start;
		border-radius: var(--radius-medium);
		border: 1.5px solid var(--color-cream-300);
		background: var(--color-white);
	}
	.method-tab > span {
		display: flex;
		flex-direction: column;
	}
	.method-tab[aria-selected='true'] {
		border-color: var(--color-forest-700);
		background: var(--color-forest-50);
		box-shadow: var(--focus-ring);
	}
	.bank-details {
		margin: 0;
		padding: 16px;
		border-radius: var(--radius-medium);
		background: var(--color-cream-50);
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.bank-details div {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.bank-details dt {
		width: 80px;
		color: var(--color-muted);
		font-size: 13px;
	}
	.bank-details dd {
		margin: 0;
		font-weight: 600;
		flex: 1;
	}
	.upload-zone {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		padding: 24px;
		border: 2px dashed var(--color-cream-400);
		border-radius: var(--radius-medium);
		background: var(--color-cream-50);
		color: var(--color-forest-700);
		cursor: pointer;
		text-align: center;
	}
	.upload-zone:hover,
	.upload-zone:focus-within {
		border-color: var(--color-forest-700);
	}
	.upload-zone input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	.summary-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.summary-list li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 10px 0;
		border-bottom: 1px solid var(--color-cream-200);
	}
	.summary-total {
		font-size: 18px;
	}
</style>
