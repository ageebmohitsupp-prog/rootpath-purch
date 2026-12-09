<script lang="ts">
	import { formatHalalasRounded } from '#lib/shared/money.ts';

	interface Props {
		bars: { monthKey: string; monthLabelAr: string; totalHalalas: number }[];
	}

	let { bars }: Props = $props();
	const highestTotal = $derived(Math.max(1, ...bars.map((bar) => bar.totalHalalas)));
</script>

<div class="chart" role="img" aria-label="المشتريات الشهرية لآخر {bars.length} أشهر">
	{#each bars as bar, barIndex (bar.monthKey)}
		<div class="bar-column">
			<div class="bar-track">
				<span class="bar-tooltip number">{formatHalalasRounded(bar.totalHalalas)}</span>
				<span
					class="bar"
					class:bar-current={barIndex === bars.length - 1}
					style:height="{Math.max(2, (bar.totalHalalas / highestTotal) * 100)}%"
					style:animation-delay="{barIndex * 60}ms"
				></span>
			</div>
			<span class="bar-label">{bar.monthLabelAr}</span>
		</div>
	{/each}
</div>

<style>
	.chart {
		display: flex;
		gap: 14px;
		height: 220px;
		align-items: stretch;
		direction: ltr;
	}
	.bar-column {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.bar-track {
		position: relative;
		flex: 1;
		display: flex;
		align-items: flex-end;
	}
	.bar {
		width: 100%;
		border-radius: 10px 10px 4px 4px;
		background: linear-gradient(180deg, #b9cbc2, #d3e6dc);
		transform-origin: bottom;
		animation: grow-up 0.8s var(--ease-out) both;
		transition: filter 0.15s;
	}
	.bar-current {
		background: linear-gradient(180deg, var(--color-forest-700), var(--color-forest-500));
	}
	.bar-column:hover .bar {
		filter: brightness(1.06);
	}
	.bar-tooltip {
		position: absolute;
		left: 50%;
		top: 0;
		transform: translate(-50%, 6px);
		padding: 3px 8px;
		border-radius: 8px;
		background: var(--color-forest-800);
		color: var(--color-white);
		font-size: 12px;
		white-space: nowrap;
		opacity: 0;
		transition: all 0.18s;
		pointer-events: none;
	}
	.bar-column:hover .bar-tooltip {
		opacity: 1;
		transform: translate(-50%, 0);
	}
	.bar-label {
		text-align: center;
		font-size: 12px;
		color: var(--color-muted);
	}
</style>
