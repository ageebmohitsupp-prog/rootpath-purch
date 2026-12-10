<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import TaxInvoiceDocument from '#lib/components/TaxInvoiceDocument.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>فاتورة {data.invoice.invoiceNumber} — إدارة Rootpath</title></svelte:head>

<div class="page-header no-print">
	<a href="/admin/companies/{data.invoice.companyId}" class="small">← حساب الشركة</a>
	<button class="button button-secondary" onclick={() => window.print()}><Icon name="print" />طباعة / PDF</button>
</div>
<TaxInvoiceDocument invoice={data.invoice} qrCodeSvg={data.qrCodeSvg} />
