<script lang="ts">
	import { formatHalalas, formatHalalasRounded } from '#lib/shared/money.ts';

	interface Props {
		halalas: number;
		/** Drop the decimals for large summary figures. */
		rounded?: boolean;
		showCurrency?: boolean;
	}

	let { halalas, rounded = false, showCurrency = true }: Props = $props();
</script>

<span class="money"><span class="number">{rounded ? formatHalalasRounded(halalas) : formatHalalas(halalas)}</span>{#if showCurrency}<span class="currency">ر.س</span>{/if}</span>

<style>
	.money {
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
		white-space: nowrap;
	}
	.currency {
		font-size: 0.78em;
		font-weight: 500;
		opacity: 0.7;
	}
</style>
