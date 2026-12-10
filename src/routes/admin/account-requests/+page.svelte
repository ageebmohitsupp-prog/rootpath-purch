<script lang="ts">
	import { enhance } from '$app/forms';
	import TemporaryPasswordNotice from '#lib/components/TemporaryPasswordNotice.svelte';
	import { formatDateTime } from '#lib/shared/dates.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let openRequestId = $state<string | null>(null);

	const views = [
		{ key: 'pending', label: 'جديدة' },
		{ key: 'approved', label: 'معتمدة' },
		{ key: 'rejected', label: 'مرفوضة' }
	];
	const fieldErrors = $derived<Record<string, string>>(form && 'fieldErrors' in form ? (form.fieldErrors ?? {}) : {});
</script>

<svelte:head><title>طلبات فتح الحساب — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">طلبات فتح الحساب</h1>
		<p class="page-description">تحققوا من السجل التجاري والرقم الضريبي، ثم حددوا الحد الائتماني وشروط الدفع.</p>
	</div>
	<nav class="tabs">
		{#each views as view (view.key)}<a class="tab" href="?view={view.key}" aria-current={data.view === view.key ? 'page' : undefined}>{view.label}</a>{/each}
	</nav>
</div>

{#if form && 'createdAccount' in form && form.createdAccount}
	<TemporaryPasswordNotice email={form.createdAccount.email} temporaryPassword={form.createdAccount.temporaryPassword} />
{/if}

<div class="stack">
	{#each data.accountRequests as accountRequest (accountRequest.id)}
		<article class="card stack">
			<div class="row-between">
				<div>
					<h2 class="card-title">{accountRequest.companyName}</h2>
					<p class="muted small">سجل تجاري <span class="number">{accountRequest.commercialRegistrationNumber}</span> · {data.volumeLabels[accountRequest.expectedMonthlyVolume]} شهرياً · <span class="number">{formatDateTime(accountRequest.createdAt)}</span></p>
				</div>
				{#if data.view === 'pending' && openRequestId !== accountRequest.id}
					<div class="row">
						<form method="POST" action="?/reject" use:enhance><input type="hidden" name="requestId" value={accountRequest.id} /><button class="button button-danger button-small">رفض</button></form>
						<button class="button button-primary button-small" onclick={() => (openRequestId = accountRequest.id)}>مراجعة واعتماد</button>
					</div>
				{/if}
			</div>
			<p class="small">{accountRequest.contactName} · <span class="number">{accountRequest.phone}</span> · <span class="number">{accountRequest.email}</span></p>

			{#if openRequestId === accountRequest.id || (form && 'requestId' in form && form.requestId === accountRequest.id)}
				<form method="POST" action="?/approve" class="stack approve-form" use:enhance>
					<input type="hidden" name="requestId" value={accountRequest.id} />
					{#if form && 'formError' in form && form.formError}<p class="alert alert-error">{form.formError}</p>{/if}
					<div class="form-grid">
						{@render field('legalName', 'الاسم القانوني للمنشأة', accountRequest.companyName)}
						{@render field('vatNumber', 'الرقم الضريبي (15 رقماً)', '')}
						{@render field('city', 'المدينة', '')}
						{@render field('addressLine', 'العنوان', '')}
						{@render field('creditLimit', 'الحد الائتماني (ر.س)', '50000')}
						{@render field('paymentTermDays', 'مدة السداد (أيام)', '30')}
						{@render field('approvalThreshold', 'حد موافقة المدير المالي (ر.س) — اختياري', '')}
					</div>
					<div class="row">
						<button class="button button-primary">اعتماد وإنشاء الحساب</button>
						<button type="button" class="button button-ghost" onclick={() => (openRequestId = null)}>إلغاء</button>
					</div>
				</form>
			{/if}
		</article>
	{:else}
		<div class="card empty-state">لا توجد طلبات هنا.</div>
	{/each}
</div>

{#snippet field(fieldName: string, label: string, defaultValue: string)}
	<label class="field">
		<span class="field-label">{label}</span>
		<input class="input" name={fieldName} value={defaultValue} aria-invalid={fieldErrors[fieldName] ? 'true' : undefined} />
		{#if fieldErrors[fieldName]}<span class="field-error">{fieldErrors[fieldName]}</span>{/if}
	</label>
{/snippet}

<style>
	.approve-form {
		padding-top: 16px;
		border-top: 1px solid var(--color-cream-200);
	}
</style>
