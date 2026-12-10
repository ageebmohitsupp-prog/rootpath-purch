import { and, asc, eq, sql } from 'drizzle-orm';
import { database, type DatabaseExecutor } from '../db/client';
import { cartItems, productCategories, products } from '../db/schema';
import { calculateLineAmounts, sumLineAmounts, type DocumentTotals, type LineAmounts } from '../../shared/money';

export const MAX_DISTINCT_CART_ITEMS = 100;

export interface CartLine extends LineAmounts {
	productId: string;
	sku: string;
	nameAr: string;
	unitLabelAr: string;
	categorySlug: string;
	imageKey: string | null;
	unitPriceHalalas: number;
	quantity: number;
}

export interface Cart {
	lines: CartLine[];
	totals: DocumentTotals;
	totalQuantity: number;
}

/** Prices always come from the products table at read time, never from the browser. */
export async function getCart(userId: string, executor: DatabaseExecutor = database): Promise<Cart> {
	const rows = await executor
		.select({
			productId: products.id,
			sku: products.sku,
			nameAr: products.nameAr,
			unitLabelAr: products.unitLabelAr,
			categorySlug: productCategories.slug,
			imageKey: products.imageKey,
			unitPriceHalalas: products.unitPriceHalalas,
			quantity: cartItems.quantity
		})
		.from(cartItems)
		.innerJoin(products, eq(products.id, cartItems.productId))
		.innerJoin(productCategories, eq(productCategories.id, products.categoryId))
		.where(and(eq(cartItems.userId, userId), eq(products.isActive, true)))
		.orderBy(asc(cartItems.addedAt));

	const lines: CartLine[] = rows.map((row) => ({ ...row, ...calculateLineAmounts(row.unitPriceHalalas, row.quantity) }));
	return {
		lines,
		totals: sumLineAmounts(lines),
		totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0)
	};
}

export async function countCartItems(userId: string): Promise<number> {
	const [row] = await database
		.select({ itemCount: sql<number>`coalesce(sum(${cartItems.quantity}), 0)::int` })
		.from(cartItems)
		.where(eq(cartItems.userId, userId));
	return row.itemCount;
}

export type CartUpdateResult = { ok: true } | { ok: false; reason: 'product_unavailable' | 'cart_full' };

/** Adds to the existing quantity (mode "add") or replaces it (mode "set"). */
export async function changeCartItemQuantity(
	userId: string,
	productId: string,
	quantity: number,
	mode: 'add' | 'set'
): Promise<CartUpdateResult> {
	const [product] = await database
		.select({ id: products.id })
		.from(products)
		.where(and(eq(products.id, productId), eq(products.isActive, true)));
	if (!product) return { ok: false, reason: 'product_unavailable' };

	const [{ distinctItems }] = await database
		.select({ distinctItems: sql<number>`count(*)::int` })
		.from(cartItems)
		.where(eq(cartItems.userId, userId));
	if (distinctItems >= MAX_DISTINCT_CART_ITEMS) {
		const [existingLine] = await database
			.select({ productId: cartItems.productId })
			.from(cartItems)
			.where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
		if (!existingLine) return { ok: false, reason: 'cart_full' };
	}

	await database
		.insert(cartItems)
		.values({ userId, productId, quantity })
		.onConflictDoUpdate({
			target: [cartItems.userId, cartItems.productId],
			set: {
				quantity: mode === 'add' ? sql`least(${cartItems.quantity} + ${quantity}, 10000)` : quantity
			}
		});
	return { ok: true };
}

export async function removeCartItem(userId: string, productId: string): Promise<void> {
	await database.delete(cartItems).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
}

export async function clearCart(userId: string, executor: DatabaseExecutor = database): Promise<void> {
	await executor.delete(cartItems).where(eq(cartItems.userId, userId));
}
