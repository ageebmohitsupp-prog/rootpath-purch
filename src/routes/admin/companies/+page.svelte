<script lang="ts">
	import Money from '#lib/components/Money.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>الشركات — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">الشركات وحدود الائتمان</h1>
		<p class="page-description">تُضاف الشركات الجديدة من «طلبات فتح الحساب».</p>
	</div>
</div>

<div class="table-wrapper">
	<table class="data-table">
		<thead>
			<tr><th>الشركة</th><th>السجل التجاري</th><th>المدينة</th><th>المستخدمون</th><th>الحالة</th><th class="cell-amount">الحد الائتماني</th><th class="cell-amount">المستحق</th><th>الاستخدام</th></tr>
		</thead>
		<tbody>
			{#each data.companies as company (company.id)}
				{@const usedPercent = company.creditLimitHalalas > 0 ? Math.min(100, Math.round((company.outstandingHalalas / company.creditLimitHalalas) * 100)) : 0}
				<tr>
					<td><a href="/admin/companies/{company.id}"><strong>{company.legalName}</strong></a></td>
					<td class="number">{company.commercialRegistrationNumber}</td>
					<td>{company.city}</td>
					<td class="number">{company.userCount}</td>
					<td><span class="badge {company.status === 'active' ? 'badge-success' : 'badge-danger'}">{company.status === 'active' ? 'نشطة' : 'موقوفة'}</span></td>
					<td class="cell-amount"><Money halalas={company.creditLimitHalalas} rounded /></td>
					<td class="cell-amount"><Money halalas={company.outstandingHalalas} rounded /></td>
					<td>
						<span class="usage"><span style:width="{usedPercent}%" class:usage-high={usedPercent >= 85}></span></span>
						<span class="small muted number">{usedPercent}%</span>
					</td>
				</tr>
			{:else}
				<tr><td colspan="8" class="empty-state">لا توجد شركات بعد.</td></tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.usage {
		display: inline-block;
		width: 80px;
		height: 6px;
		border-radius: 99px;
		background: var(--color-cream-200);
		overflow: hidden;
		vertical-align: middle;
		margin-inline-end: 6px;
	}
	.usage span {
		display: block;
		height: 100%;
		background: var(--color-forest-700);
	}
	.usage .usage-high {
		background: var(--color-danger);
	}
</style>
