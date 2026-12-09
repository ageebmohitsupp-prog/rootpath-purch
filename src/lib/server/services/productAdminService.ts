import { asc, eq } from 'drizzle-orm';
import { database } from '../db/client';
import { productCategories, products } from '../db/schema';
import { recordAuditEvent, type AuditContext } from '../security/auditLog';

export interface ProductInput {
	sku: string;
	nameAr: string;
	descriptionAr: string;
	categoryId: number;
	unitLabelAr: string;
	unitPriceHalalas: number;
	listPriceHalalas: number | null;
	isActive: boolean;
	isFeatured: boolean;
}

export async function listAllProductsForAdmin() {
	return database
		.select({ product: products, categoryNameAr: productCategories.nameAr })
		.from(products)
		.innerJoin(productCategories, eq(productCategories.id, products.categoryId))
		.orderBy(asc(productCategories.sortOrder), asc(products.nameAr));
}

export async function listCategories() {
	return database.select().from(productCategories).orderBy(asc(productCategories.sortOrder));
}

export async function getProductForAdmin(productId: string) {
	const [product] = await database.select().from(products).where(eq(products.id, productId));
	return product ?? null;
}

export type SaveProductResult = { ok: true; productId: string } | { ok: false; reason: 'duplicate_sku' | 'not_found' };

export async function saveProduct(productId: string | null, input: ProductInput, auditContext: AuditContext): Promise<SaveProductResult> {
	const [productWithSameSku] = await database.select({ id: products.id }).from(products).where(eq(products.sku, input.sku));
	if (productWithSameSku && productWithSameSku.id !== productId) return { ok: false, reason: 'duplicate_sku' };

	if (productId === null) {
		const [createdProduct] = await database.insert(products).values(input).returning({ id: products.id });
		await recordAuditEvent(auditContext, { action: 'product.created', entityType: 'product', entityId: createdProduct.id, details: { ...input } });
		return { ok: true, productId: createdProduct.id };
	}

	const before = await getProductForAdmin(productId);
	if (!before) return { ok: false, reason: 'not_found' };
	await database.update(products).set({ ...input, updatedAt: new Date() }).where(eq(products.id, productId));
	await recordAuditEvent(auditContext, {
		action: 'product.updated',
		entityType: 'product',
		entityId: productId,
		details: {
			priceFromHalalas: before.unitPriceHalalas,
			priceToHalalas: input.unitPriceHalalas,
			isActive: input.isActive
		}
	});
	return { ok: true, productId };
}
