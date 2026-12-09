<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import { formatDateTime } from '#lib/shared/dates.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let rejectingPaymentId = $state<string | null>(null);

	const views = [
		{ key: 'pending_review', label: 'بانتظار الاعتماد' },
		{ key: 'completed', label: 'معتمدة' },
		{ key: 'rejected', label: 'مرفوضة' }
	];
</script>

<svelte:head><title>اعتماد التحويلات — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">اعتماد التحويلات البنكية</h1>
		<p class="page-description">طابقوا الإيصال مع كشف البنك قبل الاعتماد. الاعتماد يسدد الفواتير ويقيد دفعة دائنة في كشف حساب العميل.</p>
	</div>
	<nav class="tabs">
		{#each views as view (view.key)}
			<a class="tab" href="?view={view.key}" aria-current={data.view === view.key ? 'page' : undefined}>{view.label}</a>
		{/each}
	</nav>
</div>

{#if form && 'reviewError' in form && form.reviewError}<p class="alert alert-error" role="alert">{form.reviewError}</p>{/if}
{#if form && 'reviewed' in form}<p class="alert alert-success" role="status">{form.reviewed === 'approve' ? 'تم اعتماد التحويل وتحديث الفواتير.' : 'تم رفض التحويل وإبلاغ العميل بالسبب.'}</p>{/if}

<div class="stack">
	{#each data.transfers as transfer (transfer.id)}
		<article class="card transfer-card" id="payment-{transfer.id}">
			<div class="transfer-main">
				<div class="stack transfer-info">
					<strong class="company">{transfer.companyName}</strong>
					<span class="muted small"><span class="number">{transfer.paymentNumber}</span> · رفعه {transfer.submittedByName} · <span class="number">{formatDateTime(transfer.createdAt)}</span></span>
					<span class="small">مرجع التحويل: <strong class="number">{transfer.bankTransferReference}</strong> · {transfer.purpose === 'order_prepayment' ? 'دفع مقدم لطلب' : 'سداد فواتير'}</span>
					{#if transfer.rejectionReason}<span class="small rejection">سبب الرفض: {transfer.rejectionReason}</span>{/if}
				</div>
				<strong class="amount"><Money halalas={transfer.amountHalalas} /></strong>
			</div>
			<div class="row-between transfer-actions">
				<a class="button button-secondary button-small" href="/admin/payments/{transfer.id}/receipt" target="_blank" rel="noopener"><Icon name="download" size={16} />الإيصال ({transfer.receiptOriginalFileName})</a>
				{#if data.view === 'pending_review'}
					<form method="POST" action="?/review" class="row" use:enhance>
						<input type="hidden" name="paymentId" value={transfer.id} />
						{#if rejectingPaymentId === transfer.id}
							<input class="input reason-input" name="rejectionReason" placeholder="سبب الرفض (يظهر للعميل)" maxlength="300" required />
							<button class="button button-danger button-small" name="decision" value="reject">تأكيد الرفض</button>
							<button type="button" class="button button-ghost button-small" onclick={() => (rejectingPaymentId = null)}>تراجع</button>
						{:else}
							<button type="button" class="button button-danger button-small" onclick={() => (rejectingPaymentId = transfer.id)}>رفض</button>
							<button class="button button-primary button-small" name="decision" value="approve"><Icon name="check" size={16} />اعتماد التحويل</button>
						{/if}
					</form>
				{/if}
			</div>
		</article>
	{:else}
		<div class="card empty-state">لا توجد تحويلات هنا.</div>
	{/each}
</div>

<style>
	.transfer-card {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.transfer-main {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		align-items: flex-start;
	}
	.transfer-info {
		--stack-gap: 4px;
	}
	.company {
		font-size: 16px;
	}
	.amount {
		font-size: 22px;
	}
	.rejection {
		color: var(--color-danger);
	}
	.transfer-actions {
		padding-top: 12px;
		border-top: 1px solid var(--color-cream-200);
	}
	.reason-input {
		height: 34px;
		width: 260px;
	}
</style>
