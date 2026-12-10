<script lang="ts">
	import { enhance } from '$app/forms';
	import { halalasToRiyals } from '#lib/shared/money.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const product = $derived(data.product);
	const fieldErrors = $derived<Record<string, string>>(form?.fieldErrors ?? {});
</script>

<svelte:head><title>{product ? product.nameAr : 'منتج جديد'} — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<a href="/admin/products" class="small">← المنتجات</a>
		<h1 class="page-title">{product ? 'تعديل منتج' : 'منتج جديد'}</h1>
	</div>
</div>

<form method="POST" action="?/save" enctype="multipart/form-data" class="card stack product-form" use:enhance={() => async ({ update }) => update({ reset: false })}>
	<div class="form-grid">
		{@render field('nameAr', 'اسم المنتج', product?.nameAr ?? '')}
		{@render field('sku', 'رمز SKU', product?.sku ?? '')}
		<label class="field">
			<span class="field-label">القسم</span>
			<select class="input" name="categoryId">
				{#each data.categories as category (category.id)}<option value={category.id} selected={product?.categoryId === category.id}>{category.nameAr}</option>{/each}
			</select>
		</label>
		{@render field('unitLabelAr', 'وحدة البيع (مثال: كرتونة 5 رزم)', product?.unitLabelAr ?? '')}
		{@render field('unitPrice', 'السعر التعاقدي قبل الضريبة (ر.س)', product ? String(halalasToRiyals(product.unitPriceHalalas)) : '')}
		{@render field('listPrice', 'سعر السوق للمقارنة (اختياري)', product?.listPriceHalalas ? String(halalasToRiyals(product.listPriceHalalas)) : '')}
	</div>
	<div class="image-field">
		<div class="image-preview">
			{#if data.productImageUrl}
				<img src={data.productImageUrl} alt="صورة {product?.nameAr ?? 'المنتج'}" width="160" height="160" />
			{:else}
				<span class="muted small">بدون صورة<br />تظهر رسمة القسم</span>
			{/if}
		</div>
		<div class="stack">
			<label class="field">
				<span class="field-label">صورة المنتج (JPG أو PNG أو WebP، حتى {data.maxImageSizeMegabytes} ميجابايت)</span>
				<input class="input" type="file" name="image" accept="image/jpeg,image/png,image/webp" aria-invalid={fieldErrors.image ? 'true' : undefined} />
				{#if fieldErrors.image}<span class="field-error">{fieldErrors.image}</span>{/if}
			</label>
			<p class="muted small">تُضغط الصورة تلقائياً وتُحذف بياناتها المخفية (مثل الموقع الجغرافي). الأفضل صورة مربعة بخلفية فاتحة.</p>
			{#if data.productImageUrl}
				<label class="row small"><input type="checkbox" name="removeImage" />حذف الصورة الحالية والرجوع لرسمة القسم</label>
			{/if}
		</div>
	</div>
	<label class="field">
		<span class="field-label">الوصف</span>
		<textarea class="input" name="descriptionAr" maxlength="1000">{product?.descriptionAr ?? ''}</textarea>
	</label>
	<div class="row">
		<label class="row small"><input type="checkbox" name="isActive" checked={product?.isActive ?? true} />معروض في المتجر</label>
		<label class="row small"><input type="checkbox" name="isFeatured" checked={product?.isFeatured ?? false} />مميز في الصفحة الرئيسية</label>
	</div>
	{#if fieldErrors.form}<p class="alert alert-error">{fieldErrors.form}</p>{/if}
	<button class="button button-primary">حفظ المنتج</button>
</form>

{#snippet field(fieldName: string, label: string, value: string)}
	<label class="field">
		<span class="field-label">{label}</span>
		<input class="input" name={fieldName} {value} aria-invalid={fieldErrors[fieldName] ? 'true' : undefined} />
		{#if fieldErrors[fieldName]}<span class="field-error">{fieldErrors[fieldName]}</span>{/if}
	</label>
{/snippet}

<style>
	.product-form {
		max-width: 860px;
	}
	.image-field {
		display: grid;
		grid-template-columns: 160px minmax(0, 1fr);
		gap: 20px;
		align-items: start;
	}
	.image-preview {
		width: 160px;
		height: 160px;
		border-radius: var(--radius-medium);
		background: var(--color-cream-100);
		display: grid;
		place-items: center;
		text-align: center;
		overflow: hidden;
	}
	.image-preview img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	@media (max-width: 600px) {
		.image-field {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.product-form .row label {
		--row-gap: 8px;
	}
</style>
