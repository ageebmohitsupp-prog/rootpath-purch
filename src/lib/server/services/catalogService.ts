import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { database } from '../db/client';
import { productCategories, products } from '../db/schema';

export interface CatalogProduct {
	id: string;
	sku: string;
	nameAr: string;
	descriptionAr: string;
	unitLabelAr: string;
	unitPriceHalalas: number;
	listPriceHalalas: number | null;
	categoryId: number;
	categorySlug: string;
	imageKey: string | null;
	categoryNameAr: string;
}

export type CatalogSortOrder = 'featured' | 'price_ascending' | 'price_descending';

export interface CatalogFilters {
	searchText?: string;
	categorySlug?: string;
	sortOrder?: CatalogSortOrder;
}

const catalogProductColumns = {
	id: products.id,
	sku: products.sku,
	nameAr: products.nameAr,
	descriptionAr: products.descriptionAr,
	unitLabelAr: products.unitLabelAr,
	unitPriceHalalas: products.unitPriceHalalas,
	listPriceHalalas: products.listPriceHalalas,
	imageKey: products.imageKey,
	categoryId: products.categoryId,
	categorySlug: productCategories.slug,
	categoryNameAr: productCategories.nameAr
};

/** Escapes LIKE wildcards so user search text is matched literally. */
function escapeLikePattern(searchText: string): string {
	return searchText.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export async function listCategoriesWithCounts() {
	return database
		.select({
			id: productCategories.id,
			slug: productCategories.slug,
			nameAr: productCategories.nameAr,
			descriptionAr: productCategories.descriptionAr,
			activeProductCount: sql<number>`count(${products.id}) filter (where ${products.isActive})::int`
		})
		.from(productCategories)
		.leftJoin(products, eq(products.categoryId, productCategories.id))
		.groupBy(productCategories.id)
		.orderBy(asc(productCategories.sortOrder));
}

export async function listActiveProducts(filters: CatalogFilters = {}): Promise<CatalogProduct[]> {
	const conditions = [eq(products.isActive, true)];
	if (filters.categorySlug) conditions.push(eq(productCategories.slug, filters.categorySlug));
	if (filters.searchText) {
		const pattern = `%${escapeLikePattern(filters.searchText)}%`;
		conditions.push(or(ilike(products.nameAr, pattern), ilike(products.sku, pattern))!);
	}

	const orderBy = {
		featured: [desc(products.isFeatured), asc(products.nameAr)],
		price_ascending: [asc(products.unitPriceHalalas)],
		price_descending: [desc(products.unitPriceHalalas)]
	}[filters.sortOrder ?? 'featured'];

	return database
		.select(catalogProductColumns)
		.from(products)
		.innerJoin(productCategories, eq(productCategories.id, products.categoryId))
		.where(and(...conditions))
		.orderBy(...orderBy)
		.limit(200);
}

/** Featured products for the public homepage. Prices are NOT returned: they are for signed-in customers only. */
export async function listFeaturedProductsForPublicPage(limit = 8) {
	return database
		.select({
			id: products.id,
			nameAr: products.nameAr,
			unitLabelAr: products.unitLabelAr,
			imageKey: products.imageKey,
			categorySlug: productCategories.slug,
			categoryNameAr: productCategories.nameAr
		})
		.from(products)
		.innerJoin(productCategories, eq(productCategories.id, products.categoryId))
		.where(and(eq(products.isActive, true), eq(products.isFeatured, true)))
		.orderBy(asc(productCategories.sortOrder), asc(products.nameAr))
		.limit(limit);
}
