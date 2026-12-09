<script lang="ts">
	import type { PartySnapshot } from '#lib/server/db/schema.ts';
	import { formatDateTime, formatNumericDate } from '#lib/shared/dates.ts';
	import Logo from './Logo.svelte';
	import Money from './Money.svelte';
	import StatusBadge from './StatusBadge.svelte';

	interface InvoiceLine {
		id: number;
		productNameSnapshot: string;
		skuSnapshot: string;
		unitLabelSnapshot: string;
		quantity: number;
		unitPriceHalalas: number;
		lineSubtotalHalalas: number;
		lineVatHalalas: number;
		lineTotalHalalas: number;
	}

	interface Props {
		invoice: {
			invoiceNumber: string;
			zatcaUuid: string;
			issuedAt: Date;
			dueDate: string;
			status: string;
			orderNumber: string;
			purchaseOrderReference: string | null;
			sellerSnapshot: PartySnapshot;
			buyerSnapshot: PartySnapshot;
			subtotalHalalas: number;
			vatHalalas: number;
			totalHalalas: number;
			amountPaidHalalas: number;
			lines: InvoiceLine[];
		};
		/** SVG markup generated on the server by `renderQrCodeSvg` (no user input inside). */
		qrCodeSvg: string;
	}

	let { invoice, qrCodeSvg }: Props = $props();
</script>

<article class="card invoice-document">
	<header class="invoice-header">
		<div class="stack invoice-title">
			<Logo height={34} />
			<div>
				<h1>فاتورة ضريبية</h1>
				<span class="muted">Tax Invoice · <span class="number">{invoice.invoiceNumber}</span></span>
			</div>
		</div>
		<div class="qr-code" aria-label="رمز الاستجابة السريعة للفاتورة الإلكترونية">
			{@html qrCodeSvg}
		</div>
	</header>

	<dl class="invoice-facts">
		<div><dt>تاريخ ووقت الإصدار</dt><dd class="number">{formatDateTime(invoice.issuedAt)}</dd></div>
		<div><dt>تاريخ الاستحقاق</dt><dd class="number">{invoice.dueDate.replaceAll('-', '/')}</dd></div>
		<div><dt>رقم الطلب</dt><dd class="number">{invoice.orderNumber}</dd></div>
		{#if invoice.purchaseOrderReference}<div><dt>أمر الشراء</dt><dd class="number">{invoice.purchaseOrderReference}</dd></div>{/if}
		<div><dt>الحالة</dt><dd><StatusBadge kind="invoice" status={invoice.status} /></dd></div>
	</dl>

	<div class="parties">
		{#each [{ title: 'البائع', party: invoice.sellerSnapshot }, { title: 'المشتري', party: invoice.buyerSnapshot }] as { title, party } (title)}
			<section class="party">
				<h2>{title}</h2>
				<strong>{party.legalName}</strong>
				<span>الرقم الضريبي: <span class="number">{party.vatNumber ?? '—'}</span></span>
				{#if party.commercialRegistration}<span>السجل التجاري: <span class="number">{party.commercialRegistration}</span></span>{/if}
				<span>{party.address}</span>
			</section>
		{/each}
	</div>

	<div class="table-wrapper">
		<table class="data-table">
			<thead>
				<tr>
					<th>الصنف</th>
					<th>الكمية</th>
					<th class="cell-amount">سعر الوحدة</th>
					<th class="cell-amount">المبلغ الخاضع للضريبة</th>
					<th class="cell-amount">الضريبة 15٪</th>
					<th class="cell-amount">الإجمالي</th>
				</tr>
			</thead>
			<tbody>
				{#each invoice.lines as line (line.id)}
					<tr>
						<td>{line.productNameSnapshot}<br /><span class="muted small"><span class="number">{line.skuSnapshot}</span> · {line.unitLabelSnapshot}</span></td>
						<td class="number">{line.quantity}</td>
						<td class="cell-amount"><Money halalas={line.unitPriceHalalas} showCurrency={false} /></td>
						<td class="cell-amount"><Money halalas={line.lineSubtotalHalalas} showCurrency={false} /></td>
						<td class="cell-amount"><Money halalas={line.lineVatHalalas} showCurrency={false} /></td>
						<td class="cell-amount"><Money halalas={line.lineTotalHalalas} showCurrency={false} /></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<dl class="invoice-totals">
		<div><dt>الإجمالي غير شامل الضريبة</dt><dd><Money halalas={invoice.subtotalHalalas} /></dd></div>
		<div><dt>مجموع ضريبة القيمة المضافة (15٪)</dt><dd><Money halalas={invoice.vatHalalas} /></dd></div>
		<div class="grand-total"><dt>الإجمالي المستحق شامل الضريبة</dt><dd><Money halalas={invoice.totalHalalas} /></dd></div>
		{#if invoice.amountPaidHalalas > 0}
			<div><dt>المدفوع</dt><dd><Money halalas={invoice.amountPaidHalalas} /></dd></div>
			<div><dt>المتبقي</dt><dd><Money halalas={invoice.totalHalalas - invoice.amountPaidHalalas} /></dd></div>
		{/if}
	</dl>

	<footer class="invoice-footer muted small">
		<span>UUID: <span class="number">{invoice.zatcaUuid}</span></span>
		<span>صدرت إلكترونياً بتاريخ <span class="number">{formatNumericDate(invoice.issuedAt)}</span> · جميع المبالغ بالريال السعودي</span>
	</footer>
</article>

<style>
	.invoice-document {
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding: 32px;
	}
	.invoice-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 20px;
	}
	.invoice-title h1 {
		font-size: 26px;
		margin-top: 12px;
	}
	.qr-code {
		width: 132px;
		height: 132px;
		padding: 8px;
		border: 1px solid var(--color-cream-300);
		border-radius: 12px;
		flex: none;
	}
	.invoice-facts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: 12px;
		margin: 0;
		padding: 16px;
		border-radius: var(--radius-medium);
		background: var(--color-cream-50);
	}
	.invoice-facts dt,
	.party h2 {
		font-size: 12px;
		color: var(--color-muted);
		font-weight: 500;
	}
	.invoice-facts dd {
		margin: 2px 0 0;
		font-weight: 600;
	}
	.parties {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	.party {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 16px;
		border: 1px solid var(--color-cream-300);
		border-radius: var(--radius-medium);
		font-size: 14px;
	}
	.invoice-totals {
		align-self: flex-end;
		width: min(420px, 100%);
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.invoice-totals div {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.invoice-totals dt {
		color: var(--color-muted);
	}
	.invoice-totals dd {
		margin: 0;
		font-weight: 600;
	}
	.invoice-totals .grand-total {
		padding: 12px 14px;
		border-radius: 12px;
		background: var(--color-forest-800);
		color: var(--color-white);
	}
	.invoice-totals .grand-total dt {
		color: #d3e6dc;
	}
	.invoice-totals .grand-total dd {
		font-weight: 800;
	}
	.invoice-footer {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 8px;
		padding-top: 14px;
		border-top: 1px solid var(--color-cream-200);
	}
	@media print {
		.invoice-document {
			border: none;
			padding: 0;
		}
	}
</style>
