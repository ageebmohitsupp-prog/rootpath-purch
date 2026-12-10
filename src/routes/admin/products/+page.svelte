<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import { productImageUrl } from '#lib/shared/productImages.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>المنتجات — إدارة Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">المنتجات والأسعار</h1>
		<p class="page-description">الأسعار قبل الضريبة. تغيير السعر لا يؤثر على الفواتير الصادرة سابقاً.</p>
	</div>
	<a class="button button-primary" href="/admin/products/new"><Icon name="plus" />منتج جديد</a>
</div>

<div class="table-wrapper">
	<table class="data-table">
		<thead><tr><th>المنتج</th><th>SKU</th><th>القسم</th><th>الوحدة</th><th class="cell-amount">السعر التعاقدي</th><th class="cell-amount">سعر السوق</th><th>الحالة</th></tr></thead>
		<tbody>
			{#each data.products as { product, categoryNameAr } (product.id)}
				<tr>
					<td class="product-cell">
						{#if product.imageKey}<img class="product-thumb" src={productImageUrl(product.imageKey)} alt="" width="40" height="40" loading="lazy" />{:else}<span class="product-thumb product-thumb-empty" title="بدون صورة"></span>{/if}
						<a href="/admin/products/{product.id}"><strong>{product.nameAr}</strong></a>{#if product.isFeatured} <span class="badge badge-brand">مميز</span>{/if}</td>
					<td class="number">{product.sku}</td>
					<td>{categoryNameAr}</td>
					<td>{product.unitLabelAr}</td>
					<td class="cell-amount"><Money halalas={product.unitPriceHalalas} /></td>
					<td class="cell-amount muted">{#if product.listPriceHalalas}<Money halalas={product.listPriceHalalas} />{:else}—{/if}</td>
					<td><span class="badge {product.isActive ? 'badge-success' : 'badge-danger'}">{product.isActive ? 'معروض' : 'مخفي'}</span></td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.product-cell {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.product-thumb {
		flex: none;
		width: 40px;
		height: 40px;
		border-radius: 8px;
		object-fit: contain;
		background: var(--color-cream-100);
	}
	.product-thumb-empty {
		display: inline-block;
		border: 1px dashed var(--color-cream-400);
	}
</style>
