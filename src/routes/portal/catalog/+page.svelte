<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import ProductIllustration from '#lib/components/ProductIllustration.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let quantityByProductId = $state<Record<string, number>>({});
	let recentlyAddedProductId = $state<string | null>(null);

	function quantityFor(productId: string): number {
		return quantityByProductId[productId] ?? 1;
	}

	function changeQuantity(productId: string, delta: number): void {
		quantityByProductId[productId] = Math.min(10_000, Math.max(1, quantityFor(productId) + delta));
	}

	function savingsPercent(unitPriceHalalas: number, listPriceHalalas: number | null): number {
		if (!listPriceHalalas || listPriceHalalas <= unitPriceHalalas) return 0;
		return Math.round(((listPriceHalalas - unitPriceHalalas) / listPriceHalalas) * 100);
	}

	function filterHref(overrides: Record<string, string>): string {
		const params = new URLSearchParams();
		const merged = { search: data.filters.searchText, category: data.filters.categorySlug, sort: data.filters.sortOrder, ...overrides };
		for (const [key, value] of Object.entries(merged)) if (value && !(key === 'sort' && value === 'featured')) params.set(key, value);
		const query = params.toString();
		return query ? `?${query}` : '?';
	}

	const totalProductCount = $derived(data.categories.reduce((sum, category) => sum + category.activeProductCount, 0));
</script>

<svelte:head><title>المتجر — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">المتجر</h1>
		<p class="page-description">أسعاركم التعاقدية قبل الضريبة، مع توصيل خلال 48 ساعة.</p>
	</div>
	<form method="GET" class="row catalog-search" role="search">
		{#if data.filters.categorySlug}<input type="hidden" name="category" value={data.filters.categorySlug} />{/if}
		<input class="input" type="search" name="search" value={data.filters.searchText} placeholder="اسم المنتج أو رمز SKU" aria-label="بحث" maxlength="80" />
		<select class="input sort-select" name="sort" aria-label="ترتيب" onchange={(event) => event.currentTarget.form?.requestSubmit()}>
			<option value="featured" selected={data.filters.sortOrder === 'featured'}>الأكثر طلباً</option>
			<option value="price_ascending" selected={data.filters.sortOrder === 'price_ascending'}>السعر: الأقل أولاً</option>
			<option value="price_descending" selected={data.filters.sortOrder === 'price_descending'}>السعر: الأعلى أولاً</option>
		</select>
		<button class="button button-secondary"><Icon name="search" size={16} />بحث</button>
	</form>
</div>

<nav class="category-pills" aria-label="الأقسام">
	<a href={filterHref({ category: '' })} class="category-pill" aria-current={!data.filters.categorySlug ? 'page' : undefined}>
		الكل <span class="number">{totalProductCount}</span>
	</a>
	{#each data.categories as category (category.id)}
		<a href={filterHref({ category: category.slug })} class="category-pill" aria-current={data.filters.categorySlug === category.slug ? 'page' : undefined}>
			{category.nameAr} <span class="number">{category.activeProductCount}</span>
		</a>
	{/each}
</nav>

{#if form && 'cartError' in form && form.cartError}
	<p class="alert alert-error" role="alert">{form.cartError}</p>
{/if}

{#if data.products.length === 0}
	<div class="card empty-state">
		{#if data.filters.searchText}لا توجد منتجات مطابقة لـ «{data.filters.searchText}».{:else}لا توجد منتجات في هذا القسم حالياً.{/if}
	</div>
{:else}
	<div class="grid product-grid">
		{#each data.products as product (product.id)}
			{@const discount = savingsPercent(product.unitPriceHalalas, product.listPriceHalalas)}
			<article class="card card-interactive product-card">
				<div class="product-media">
					<ProductIllustration categorySlug={product.categorySlug} imageKey={product.imageKey} height={150} />
					{#if discount > 0}<span class="discount-tag number">-{discount}%</span>{/if}
				</div>
				<span class="product-category">{product.categoryNameAr}</span>
				<h2 class="product-name">{product.nameAr}</h2>
				<span class="muted small"><span class="number">{product.sku}</span> · {product.unitLabelAr}</span>
				<span class="stock-note"><span></span>متوفر · توصيل خلال 48 ساعة</span>
				<div class="price-row">
					<strong class="price"><Money halalas={product.unitPriceHalalas} /></strong>
					{#if discount > 0 && product.listPriceHalalas}<s class="list-price muted number"><Money halalas={product.listPriceHalalas} showCurrency={false} /></s>{/if}
				</div>
				<form
					method="POST"
					action="?/addToCart"
					class="add-form"
					use:enhance={() => {
						return async ({ result, update }) => {
							await update({ reset: false, invalidateAll: true });
							if (result.type === 'success') {
								recentlyAddedProductId = product.id;
								quantityByProductId[product.id] = 1;
								setTimeout(() => (recentlyAddedProductId = null), 2200);
							}
						};
					}}
				>
					<input type="hidden" name="productId" value={product.id} />
					<div class="stepper">
						<button type="button" onclick={() => changeQuantity(product.id, 1)} aria-label="زيادة الكمية"><Icon name="plus" size={14} strokeWidth={2.4} /></button>
						<input type="number" name="quantity" min="1" max="10000" value={quantityFor(product.id)} oninput={(event) => (quantityByProductId[product.id] = Number(event.currentTarget.value) || 1)} aria-label="الكمية" class="number" />
						<button type="button" onclick={() => changeQuantity(product.id, -1)} aria-label="إنقاص الكمية"><Icon name="minus" size={14} strokeWidth={2.4} /></button>
					</div>
					<button class="button button-primary add-button" class:added={recentlyAddedProductId === product.id}>
						{#if recentlyAddedProductId === product.id}<Icon name="check" size={16} strokeWidth={2.6} />أُضيف{:else}أضف{/if}
					</button>
				</form>
			</article>
		{/each}
	</div>
{/if}

<style>
	.catalog-search {
		--row-gap: 8px;
		flex-wrap: nowrap;
	}
	.catalog-search .input {
		height: 42px;
		background: var(--color-white);
	}
	.sort-select {
		width: auto;
	}
	.category-pills {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 20px;
	}
	.category-pill {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 38px;
		padding: 0 14px;
		border-radius: 99px;
		border: 1px solid var(--color-cream-300);
		background: var(--color-white);
		color: var(--color-ink-soft);
		font-size: 13.5px;
		font-weight: 600;
	}
	.category-pill span {
		font-size: 12px;
		color: var(--color-muted);
	}
	.category-pill[aria-current='page'] {
		background: var(--color-forest-800);
		border-color: var(--color-forest-800);
		color: var(--color-white);
	}
	.category-pill[aria-current='page'] span {
		color: #b9cbc2;
	}
	.product-grid {
		--grid-min: 250px;
	}
	.product-card {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 14px;
	}
	.product-media {
		position: relative;
	}
	.discount-tag {
		position: absolute;
		top: 10px;
		inset-inline-start: 10px;
		padding: 2px 8px;
		border-radius: 8px;
		background: var(--color-leaf-500);
		color: var(--color-white);
		font-size: 12px;
		font-weight: 700;
	}
	.product-category {
		margin-top: 8px;
		font-size: 12px;
		font-weight: 600;
		color: var(--color-leaf-700);
	}
	.product-name {
		font-size: 15.5px;
		line-height: 1.4;
	}
	.stock-note {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		color: var(--color-success);
	}
	.stock-note span {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: #10b981;
	}
	.price-row {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin-top: auto;
		padding-top: 6px;
	}
	.price {
		font-size: 19px;
	}
	.list-price {
		font-size: 13px;
	}
	.add-form {
		display: flex;
		gap: 8px;
	}
	.stepper {
		display: flex;
		align-items: center;
		border: 1px solid var(--color-cream-300);
		border-radius: 12px;
		overflow: hidden;
	}
	.stepper button {
		width: 34px;
		height: 40px;
		border: none;
		background: var(--color-cream-50);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.stepper button:hover {
		background: var(--color-cream-200);
	}
	.stepper input {
		width: 48px;
		height: 40px;
		border: none;
		text-align: center;
		-moz-appearance: textfield;
		appearance: textfield;
	}
	.stepper input::-webkit-inner-spin-button {
		-webkit-appearance: none;
	}
	.add-button {
		flex: 1;
	}
	.add-button.added {
		background: var(--color-success);
	}
</style>
