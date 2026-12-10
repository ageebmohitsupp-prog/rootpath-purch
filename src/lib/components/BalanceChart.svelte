<script lang="ts">
	interface Props {
		/** Running balance after each entry, oldest first (halalas). */
		balances: number[];
	}

	let { balances }: Props = $props();

	const chartWidth = 640;
	const chartHeight = 180;

	const points = $derived.by(() => {
		if (balances.length === 0) return [];
		const values = balances.length === 1 ? [balances[0], balances[0]] : balances;
		const highest = Math.max(...values, 0);
		const lowest = Math.min(...values, 0);
		const range = Math.max(1, highest - lowest);
		return values.map((value, index) => ({
			x: (index / (values.length - 1)) * chartWidth,
			y: chartHeight - 10 - ((value - lowest) / range) * (chartHeight - 20)
		}));
	});

	const linePath = $derived(points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' '));
	const areaPath = $derived(points.length ? `${linePath} L${chartWidth},${chartHeight} L0,${chartHeight} Z` : '');
</script>

{#if points.length > 0}
	<svg viewBox="0 0 {chartWidth} {chartHeight}" class="balance-chart" preserveAspectRatio="none" role="img" aria-label="تطور الرصيد خلال الفترة">
		<defs>
			<linearGradient id="balance-area" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0%" stop-color="#165C4B" stop-opacity=".22" />
				<stop offset="100%" stop-color="#165C4B" stop-opacity="0" />
			</linearGradient>
		</defs>
		<path d={areaPath} fill="url(#balance-area)" />
		<path d={linePath} fill="none" stroke="#165C4B" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
		{#each points as point, pointIndex (pointIndex)}
			{#if pointIndex === points.length - 1}<circle cx={point.x} cy={point.y} r="5" fill="#E8894A" stroke="#fff" stroke-width="2" />{/if}
		{/each}
	</svg>
{/if}

<style>
	.balance-chart {
		width: 100%;
		height: 180px;
		direction: ltr;
	}
</style>
