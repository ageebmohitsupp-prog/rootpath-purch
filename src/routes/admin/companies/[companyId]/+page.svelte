<script lang="ts">
	import { enhance } from '$app/forms';
	import Money from '#lib/components/Money.svelte';
	import TemporaryPasswordNotice from '#lib/components/TemporaryPasswordNotice.svelte';
	import { formatDateTime, formatNumericDate } from '#lib/shared/dates.ts';
	import { halalasToRiyals } from '#lib/shared/money.ts';
	import { ROLE_LABELS_AR } from '#lib/shared/roles.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const company = $derived(data.company);

	const termsErrors = $derived<Record<string, string>>(form && 'termsErrors' in form ? (form.termsErrors ?? {}) : {});
	const userErrors = $derived<Record<string, string>>(form && 'userErrors' in form ? (form.userErrors ?? {}) : {});
	const enhanceWithoutReset = () => async ({ update }: { update: (options?: { reset?: boolean }) => Promise<void> }) => update({ reset: false });
</script>

<svelte:head><title>{company.legalName} — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<a href="/admin/companies" class="small">← الشركات</a>
		<h1 class="page-title">{company.legalName}</h1>
		<p class="page-description">سجل تجاري <span class="number">{company.commercialRegistrationNumber}</span> · منذ <span class="number">{formatNumericDate(company.createdAt)}</span></p>
	</div>
</div>

{#if form && 'createdCredentials' in form && form.createdCredentials}
	<TemporaryPasswordNotice email={form.createdCredentials.email} temporaryPassword={form.createdCredentials.temporaryPassword} />
{/if}

<div class="credit-strip">
	{#each [{ label: 'الحد الائتماني', halalas: data.credit.creditLimitHalalas }, { label: 'المستحق', halalas: data.credit.outstandingInvoicesHalalas }, { label: 'محجوز لطلبات معلقة', halalas: data.credit.reservedForPendingOrdersHalalas }, { label: 'المتاح', halalas: data.credit.availableHalalas }] as tile (tile.label)}
		<div class="card tile"><span class="muted small">{tile.label}</span><strong><Money halalas={tile.halalas} /></strong></div>
	{/each}
</div>

<div class="company-layout">
	<form method="POST" action="?/updateTerms" class="card stack" use:enhance={enhanceWithoutReset}>
		<h2 class="card-title">بيانات الشركة وشروط الائتمان</h2>
		{#if form && 'termsSaved' in form}<p class="alert alert-success">تم الحفظ وتسجيل التغيير في سجل التدقيق.</p>{/if}
		<div class="form-grid">
			{@render field('legalName', 'الاسم القانوني', company.legalName, termsErrors)}
			{@render field('vatNumber', 'الرقم الضريبي', company.vatNumber ?? '', termsErrors)}
			{@render field('city', 'المدينة', company.city, termsErrors)}
			{@render field('addressLine', 'العنوان', company.addressLine, termsErrors)}
			{@render field('creditLimit', 'الحد الائتماني (ر.س)', String(halalasToRiyals(company.creditLimitHalalas)), termsErrors)}
			{@render field('paymentTermDays', 'مدة السداد (أيام)', String(company.paymentTermDays), termsErrors)}
			{@render field('approvalThreshold', 'حد موافقة المدير المالي (ر.س) — فارغ = بلا موافقة', company.approvalThresholdHalalas === null ? '' : String(halalasToRiyals(company.approvalThresholdHalalas)), termsErrors)}
			<label class="field">
				<span class="field-label">الحالة</span>
				<select class="input" name="status">
					<option value="active" selected={company.status === 'active'}>نشطة</option>
					<option value="suspended" selected={company.status === 'suspended'}>موقوفة (يمنع الدخول والطلب)</option>
				</select>
			</label>
		</div>
		<button class="button button-primary">حفظ التغييرات</button>
	</form>

	<section class="card stack">
		<h2 class="card-title">المستخدمون</h2>
		<ul class="user-list">
			{#each data.companyUsers as companyUser (companyUser.id)}
				<li class:inactive={!companyUser.isActive}>
					<span class="stack user-info">
						<strong>{companyUser.fullName}</strong>
						<span class="muted small"><span class="number">{companyUser.email}</span> · {ROLE_LABELS_AR[companyUser.role]}</span>
						<span class="muted small">آخر دخول: {companyUser.lastLoginAt ? formatDateTime(companyUser.lastLoginAt) : 'لم يدخل بعد'}</span>
					</span>
					<span class="row user-actions">
						<form method="POST" action="?/resetPassword" use:enhance>
							<input type="hidden" name="userId" value={companyUser.id} /><input type="hidden" name="email" value={companyUser.email} />
							<button class="button button-secondary button-small">كلمة مرور جديدة</button>
						</form>
						<form method="POST" action="?/setUserActive" use:enhance>
							<input type="hidden" name="userId" value={companyUser.id} /><input type="hidden" name="isActive" value={String(!companyUser.isActive)} />
							<button class="button button-small {companyUser.isActive ? 'button-danger' : 'button-secondary'}">{companyUser.isActive ? 'إيقاف' : 'تفعيل'}</button>
						</form>
					</span>
				</li>
			{/each}
		</ul>

		<form method="POST" action="?/addUser" class="stack add-user" use:enhance>
			<h3 class="card-title">إضافة مستخدم</h3>
			<div class="form-grid">
				{@render field('fullName', 'الاسم', '', userErrors)}
				{@render field('email', 'البريد الإلكتروني', '', userErrors)}
				{@render field('phone', 'الجوال (اختياري)', '', userErrors)}
				<label class="field">
					<span class="field-label">الصلاحية</span>
					<select class="input" name="role">
						{#each data.companyRoles as role (role)}<option value={role}>{ROLE_LABELS_AR[role]}</option>{/each}
					</select>
				</label>
			</div>
			<button class="button button-secondary">إضافة وإنشاء كلمة مرور مؤقتة</button>
		</form>
	</section>
</div>

<section class="card statement-card">
	<h2 class="card-title">حركة الحساب (آخر 90 يوماً)</h2>
	<div class="table-wrapper">
		<table class="data-table">
			<thead><tr><th>التاريخ</th><th>المرجع</th><th>البيان</th><th class="cell-amount">مدين</th><th class="cell-amount">دائن</th><th class="cell-amount">الرصيد</th></tr></thead>
			<tbody>
				{#each data.statement.lines as line (line.id)}
					<tr>
						<td class="number">{formatNumericDate(line.entryDate)}</td>
						<td>{#if line.invoiceId}<a class="number" href="/admin/invoices/{line.invoiceId}">{line.referenceNumber}</a>{:else}<span class="number">{line.referenceNumber}</span>{/if}</td>
						<td>{line.descriptionAr}</td>
						<td class="cell-amount">{#if line.debitHalalas}<Money halalas={line.debitHalalas} showCurrency={false} />{/if}</td>
						<td class="cell-amount">{#if line.creditHalalas}<Money halalas={line.creditHalalas} showCurrency={false} />{/if}</td>
						<td class="cell-amount"><Money halalas={line.runningBalanceHalalas} showCurrency={false} /></td>
					</tr>
				{:else}
					<tr><td colspan="6" class="empty-state">لا توجد حركات.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

{#snippet field(fieldName: string, label: string, value: string, errors: Record<string, string>)}
	<label class="field">
		<span class="field-label">{label}</span>
		<input class="input" name={fieldName} {value} aria-invalid={errors[fieldName] ? 'true' : undefined} />
		{#if errors[fieldName]}<span class="field-error">{errors[fieldName]}</span>{/if}
	</label>
{/snippet}

<style>
	.credit-strip {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 12px;
		margin-bottom: 16px;
	}
	.tile {
		display: flex;
		flex-direction: column;
		padding: 16px;
	}
	.tile strong {
		font-size: 19px;
	}
	.company-layout {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
		align-items: start;
	}
	@media (max-width: 1100px) {
		.company-layout {
			grid-template-columns: 1fr;
		}
	}
	.user-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.user-list li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		flex-wrap: wrap;
		padding: 12px 0;
		border-bottom: 1px solid var(--color-cream-200);
	}
	.user-list li.inactive {
		opacity: 0.55;
	}
	.user-info {
		--stack-gap: 0;
	}
	.user-actions {
		--row-gap: 6px;
	}
	.add-user {
		padding-top: 8px;
	}
	.statement-card {
		margin-top: 16px;
	}
	.statement-card .table-wrapper {
		margin-top: 12px;
	}
</style>
