<script lang="ts">
	import { formatDateTime } from '#lib/shared/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const ENTITY_LABELS: Record<string, string> = {
		payment: 'المدفوعات',
		invoice: 'الفواتير',
		order: 'الطلبات',
		company: 'الشركات',
		user: 'المستخدمون',
		product: 'المنتجات',
		account_request: 'طلبات الحساب'
	};
</script>

<svelte:head><title>سجل التدقيق — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">سجل التدقيق</h1>
		<p class="page-description">كل عملية مالية وأمنية مسجلة هنا. السجل للإضافة فقط: قاعدة البيانات تمنع تعديله أو حذفه.</p>
	</div>
	<nav class="tabs">
		<a class="tab" href="?" aria-current={!data.entityType ? 'page' : undefined}>الكل</a>
		{#each data.entityTypes as entityType (entityType)}<a class="tab" href="?type={entityType}" aria-current={data.entityType === entityType ? 'page' : undefined}>{ENTITY_LABELS[entityType]}</a>{/each}
	</nav>
</div>

<div class="table-wrapper">
	<table class="data-table">
		<thead><tr><th>الوقت</th><th>الإجراء</th><th>المنفذ</th><th>التفاصيل</th><th>IP</th></tr></thead>
		<tbody>
			{#each data.entries as entry (entry.id)}
				<tr>
					<td class="number small">{formatDateTime(entry.createdAt)}</td>
					<td><code class="number">{entry.action}</code></td>
					<td>{entry.actorName ?? 'النظام'}</td>
					<td class="details number">{JSON.stringify(entry.details)}</td>
					<td class="number small muted">{entry.ipAddress ?? '—'}</td>
				</tr>
			{:else}
				<tr><td colspan="5" class="empty-state">لا توجد أحداث.</td></tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	code {
		font-size: 12.5px;
		padding: 2px 6px;
		border-radius: 6px;
		background: var(--color-cream-200);
	}
	.details {
		font-size: 12px;
		max-width: 420px;
		word-break: break-word;
		color: var(--color-muted);
	}
</style>
