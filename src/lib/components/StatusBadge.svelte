<script lang="ts">
	import {
		INVOICE_STATUS_PRESENTATION,
		ORDER_STATUS_PRESENTATION,
		PAYMENT_STATUS_PRESENTATION
	} from '#lib/shared/statusLabels.ts';

	interface Props {
		kind: 'order' | 'invoice' | 'payment';
		status: string;
	}

	let { kind, status }: Props = $props();

	const presentationByKind = {
		order: ORDER_STATUS_PRESENTATION,
		invoice: INVOICE_STATUS_PRESENTATION,
		payment: PAYMENT_STATUS_PRESENTATION
	};

	const presentation = $derived(presentationByKind[kind][status] ?? { labelAr: status, tone: 'neutral' });
</script>

<span class="badge badge-{presentation.tone}">{presentation.labelAr}</span>
