<script lang="ts">
	import BalanceChart from '#lib/components/BalanceChart.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import { formatNumericDate } from '#lib/shared/dates.ts';
	import { STATEMENT_PERIODS } from './statementPeriod.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const statement = $derived(data.statement);

	const balances = $derived([statement.openingBalanceHalalas, ...statement.lines.map((line) => line.runningBalanceHalalas)]);
	const exportQuery = $derived(`from=${data.period.fromDate}&to=${data.period.toDate}`);

	const summaryTiles = $derived([
		{ label: 'الرصيد الافتتاحي', halalas: statement.openingBalanceHalalas },
		{ label: 'فواتير (مدين)', halalas: statement.totalDebitHalalas },
		{ label: 'مدفوعات (دائن)', halalas: statement.totalCreditHalalas },
		{ label: 'الرصيد الختامي', halalas: statement.closingBalanceHalalas }
	]);
</script>

<svelte:head><title>كشف الحساب — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">كشف الحساب</h1>
		<p class="page-description">
			من <span class="number">{data.period.fromDate.replaceAll('-', '/')}</span> إلى <span class="number">{data.period.toDate.replaceAll('-', '/')}</span> · {data.currentUser.companyName} · ريال سعودي
		</p>
	</div>
	<div class="row no-print">
		<nav class="tabs" aria-label="الفترة">
			{#each STATEMENT_PERIODS as period (period.key)}
				<a class="tab" href="?period={period.key}" aria-current={data.period.periodKey === period.key ? 'page' : undefined}>{period.labelAr}</a>
			{/each}
		</nav>
		<a class="button button-secondary" href="/portal/statement/export?{exportQuery}" download><Icon name="download" />Excel</a>
		<button class="button button-secondary" onclick={() => window.print()}><Icon name="print" />PDF</button>
	</div>
</div>

<form method="GET" class="row custom-period no-print">
	<label class="row small">من <input class="input date-input" type="date" name="from" value={data.period.fromDate} /></label>
	<label class="row small">إلى <input class="input date-input" type="date" name="to" value={data.period.toDate} /></label>
	<button class="button button-secondary button-small">عرض</button>
</form>

<div class="summary-grid">
	{#each summaryTiles as tile, tileIndex (tile.label)}
		<div class="card summary-tile" class:summary-closing={tileIndex === summaryTiles.length - 1}>
			<span class="small">{tile.label}</span>
			<strong><Money halalas={tile.halalas} /></strong>
		</div>
	{/each}
</div>

<section class="card chart-card">
	<div class="row-between">
		<h2 class="card-title">تطور الرصيد</h2>
		<span class="muted small">الرصيد الختامي <strong><Money halalas={statement.closingBalanceHalalas} /></strong></span>
	</div>
	<BalanceChart {balances} />
</section>

<div class="table-wrapper">
	<table class="data-table">
		<thead>
			<tr>
				<th>التاريخ</th>
				<th>المرجع</th>
				<th>البيان</th>
				<th class="cell-amount">مدين</th>
				<th class="cell-amount">دائن</th>
				<th class="cell-amount">الرصيد</th>
			</tr>
		</thead>
		<tbody>
			<tr class="opening-row">
				<td class="number">{data.period.fromDate.replaceAll('-', '/')}</td>
				<td>—</td>
				<td>رصيد افتتاحي</td>
				<td></td>
				<td></td>
				<td class="cell-amount"><Money halalas={statement.openingBalanceHalalas} showCurrency={false} /></td>
			</tr>
			{#each statement.lines as line (line.id)}
				<tr>
					<td class="number">{formatNumericDate(line.entryDate)}</td>
					<td>
						{#if line.invoiceId}<a href="/portal/invoices/{line.invoiceId}" class="number">{line.referenceNumber}</a>{:else}<span class="number">{line.referenceNumber}</span>{/if}
					</td>
					<td>{line.descriptionAr}</td>
					<td class="cell-amount debit">{#if line.debitHalalas}<Money halalas={line.debitHalalas} showCurrency={false} />{/if}</td>
					<td class="cell-amount credit">{#if line.creditHalalas}<Money halalas={line.creditHalalas} showCurrency={false} />{/if}</td>
					<td class="cell-amount"><strong><Money halalas={line.runningBalanceHalalas} showCurrency={false} /></strong></td>
				</tr>
			{:else}
				<tr><td colspan="6" class="empty-state">لا توجد حركات في هذه الفترة.</td></tr>
			{/each}
		</tbody>
		<tfoot>
			<tr>
				<td colspan="3">الرصيد الختامي المستحق</td>
				<td class="cell-amount"><Money halalas={statement.totalDebitHalalas} showCurrency={false} /></td>
				<td class="cell-amount"><Money halalas={statement.totalCreditHalalas} showCurrency={false} /></td>
				<td class="cell-amount"><Money halalas={statement.closingBalanceHalalas} /></td>
			</tr>
		</tfoot>
	</table>
</div>

<style>
	.custom-period {
		margin-bottom: 16px;
		--row-gap: 10px;
	}
	.custom-period label {
		--row-gap: 6px;
	}
	.date-input {
		height: 36px;
		width: auto;
		background: var(--color-white);
	}
	.summary-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
		gap: 12px;
		margin-bottom: 16px;
	}
	.summary-tile {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 16px 18px;
	}
	.summary-tile span {
		color: var(--color-muted);
	}
	.summary-tile strong {
		font-size: 20px;
	}
	.summary-closing {
		background: var(--color-forest-800);
		border-color: var(--color-forest-800);
		color: var(--color-white);
	}
	.summary-closing span {
		color: #b9cbc2;
	}
	.chart-card {
		margin-bottom: 16px;
	}
	.opening-row td {
		background: var(--color-cream-50);
		font-weight: 600;
	}
	.debit {
		color: var(--color-ink);
	}
	.credit {
		color: var(--color-success);
	}
</style>
