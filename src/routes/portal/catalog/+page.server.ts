import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { changeCartItemQuantity } from '#lib/server/services/cartService.ts';
import { listActiveProducts, listCategoriesWithCounts, type CatalogSortOrder } from '#lib/server/services/catalogService.ts';
import { parseFormSubmission, quantityField, uuidField } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

const SORT_ORDERS: CatalogSortOrder[] = ['featured', 'price_ascending', 'price_descending'];

export const load: PageServerLoad = async (event) => {
	requireCompanyUser(event, 'catalog:browse');
	const searchParams = event.url.searchParams;

	const searchText = (searchParams.get('search') ?? '').trim().slice(0, 80);
	const categorySlug = (searchParams.get('category') ?? '').slice(0, 40);
	const requestedSort = searchParams.get('sort') as CatalogSortOrder;
	const sortOrder = SORT_ORDERS.includes(requestedSort) ? requestedSort : 'featured';

	const [categories, products] = await Promise.all([
		listCategoriesWithCounts(),
		listActiveProducts({ searchText: searchText || undefined, categorySlug: categorySlug || undefined, sortOrder })
	]);

	return { categories, products, filters: { searchText, categorySlug, sortOrder } };
};

const addToCartSchema = z.object({ productId: uuidField, quantity: quantityField });

export const actions: Actions = {
	addToCart: async (event) => {
		const currentUser = requireCompanyUser(event, 'orders:place');
		const submission = await parseFormSubmission(event.request, addToCartSchema);
		if (!submission.ok) return fail(400, { cartError: Object.values(submission.fieldErrors)[0] });

		const result = await changeCartItemQuantity(currentUser.id, submission.data.productId, submission.data.quantity, 'add');
		if (!result.ok) {
			const message = result.reason === 'cart_full' ? 'السلة ممتلئة (100 صنف كحد أقصى).' : 'هذا المنتج غير متاح حالياً.';
			return fail(400, { cartError: message });
		}
		return { addedProductId: submission.data.productId };
	}
};
