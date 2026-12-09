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

<form method="POST" action="?/save" class="card stack product-form" use:enhance={() => async ({ update }) => update({ reset: false })}>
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
	.product-form .row label {
		--row-gap: 8px;
	}
</style>
