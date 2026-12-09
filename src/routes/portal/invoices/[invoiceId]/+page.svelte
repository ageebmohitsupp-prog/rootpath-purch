<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import TaxInvoiceDocument from '#lib/components/TaxInvoiceDocument.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const outstandingHalalas = $derived(data.invoice.totalHalalas - data.invoice.amountPaidHalalas);
</script>

<svelte:head><title>فاتورة {data.invoice.invoiceNumber} — Rootpath</title></svelte:head>

<div class="page-header no-print">
	<a href="/portal/invoices" class="small">← كل الفواتير</a>
	<div class="row">
		<button class="button button-secondary" onclick={() => window.print()}><Icon name="print" />طباعة / حفظ PDF</button>
		{#if data.permissions.canPayInvoices && outstandingHalalas > 0 && data.invoice.status !== 'void'}
			<a class="button button-primary" href="/portal/pay?invoice={data.invoice.id}"><Icon name="card" />سداد الفاتورة</a>
		{/if}
	</div>
</div>

<TaxInvoiceDocument invoice={data.invoice} qrCodeSvg={data.qrCodeSvg} />
