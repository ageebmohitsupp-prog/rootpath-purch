import { and, eq, gte, inArray, sql } from 'drizzle-orm';
import { database } from '../db/client';
import { orderItems, orders, productCategories, products } from '../db/schema';

const SPENDING_ORDER_STATUSES = ['confirmed', 'out_for_delivery', 'delivered'] as const;

export interface MonthlySpendingBar {
	monthKey: string;
	monthLabelAr: string;
	totalHalalas: number;
}

const ARABIC_MONTH_NAMES = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export async function getMonthlySpending(companyId: string, numberOfMonths = 6): Promise<MonthlySpendingBar[]> {
	const now = new Date();
	const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (numberOfMonths - 1), 1));

	const rows = await database
		.select({
			monthKey: sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Riyadh', 'YYYY-MM')`,
			totalHalalas: sql<string>`sum(${orders.totalHalalas})`
		})
		.from(orders)
		.where(and(eq(orders.companyId, companyId), inArray(orders.status, [...SPENDING_ORDER_STATUSES]), gte(orders.createdAt, firstMonth)))
		.groupBy(sql`1`);

	const totalsByMonth = new Map(rows.map((row) => [row.monthKey, Number(row.totalHalalas)]));
	return Array.from({ length: numberOfMonths }, (_, index) => {
		const monthDate = new Date(Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + index, 1));
		const monthKey = `${monthDate.getUTCFullYear()}-${String(monthDate.getUTCMonth() + 1).padStart(2, '0')}`;
		return { monthKey, monthLabelAr: ARABIC_MONTH_NAMES[monthDate.getUTCMonth()], totalHalalas: totalsByMonth.get(monthKey) ?? 0 };
	});
}

export async function getSpendingByCategory(companyId: string, sinceDays = 180) {
	const since = new Date(Date.now() - sinceDays * 86_400_000);
	const rows = await database
		.select({
			categoryNameAr: productCategories.nameAr,
			categorySlug: productCategories.slug,
			subtotalHalalas: sql<string>`sum(${orderItems.lineSubtotalHalalas})`
		})
		.from(orderItems)
		.innerJoin(orders, eq(orders.id, orderItems.orderId))
		.innerJoin(products, eq(products.id, orderItems.productId))
		.innerJoin(productCategories, eq(productCategories.id, products.categoryId))
		.where(and(eq(orders.companyId, companyId), inArray(orders.status, [...SPENDING_ORDER_STATUSES]), gte(orders.createdAt, since)))
		.groupBy(productCategories.id)
		.orderBy(sql`3 desc`);

	const grandTotal = rows.reduce((sum, row) => sum + Number(row.subtotalHalalas), 0);
	return rows.map((row) => ({
		categoryNameAr: row.categoryNameAr,
		categorySlug: row.categorySlug,
		subtotalHalalas: Number(row.subtotalHalalas),
		sharePercent: grandTotal > 0 ? Math.round((Number(row.subtotalHalalas) / grandTotal) * 100) : 0
	}));
}

export async function getFrequentlyOrderedProducts(companyId: string, limit = 4) {
	return database
		.select({
			id: products.id,
			nameAr: products.nameAr,
			unitLabelAr: products.unitLabelAr,
			unitPriceHalalas: products.unitPriceHalalas,
			imageKey: products.imageKey,
			categorySlug: productCategories.slug,
			timesOrdered: sql<number>`count(*)::int`
		})
		.from(orderItems)
		.innerJoin(orders, eq(orders.id, orderItems.orderId))
		.innerJoin(products, eq(products.id, orderItems.productId))
		.innerJoin(productCategories, eq(productCategories.id, products.categoryId))
		.where(and(eq(orders.companyId, companyId), eq(products.isActive, true)))
		.groupBy(products.id, productCategories.slug)
		.orderBy(sql`count(*) desc`)
		.limit(limit);
}
