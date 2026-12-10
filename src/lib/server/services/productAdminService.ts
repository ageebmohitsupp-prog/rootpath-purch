import { asc, eq } from 'drizzle-orm';
import { database } from '../db/client';
import { productCategories, products } from '../db/schema';
import { recordAuditEvent, type AuditContext } from '../security/auditLog';
import { deleteProductImage } from '../storage/productImageStorage';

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

/** What to do with the product photo on save. */
export type ProductImageChange = { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; newImageKey: string };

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

export async function saveProduct(
	productId: string | null,
	input: ProductInput,
	imageChange: ProductImageChange,
	auditContext: AuditContext
): Promise<SaveProductResult> {
	const [productWithSameSku] = await database.select({ id: products.id }).from(products).where(eq(products.sku, input.sku));
	if (productWithSameSku && productWithSameSku.id !== productId) return { ok: false, reason: 'duplicate_sku' };

	const newImageKey = imageChange.kind === 'replace' ? imageChange.newImageKey : null;

	if (productId === null) {
		const [createdProduct] = await database
			.insert(products)
			.values({ ...input, imageKey: newImageKey })
			.returning({ id: products.id });
		await recordAuditEvent(auditContext, { action: 'product.created', entityType: 'product', entityId: createdProduct.id, details: { ...input } });
		return { ok: true, productId: createdProduct.id };
	}

	const before = await getProductForAdmin(productId);
	if (!before) return { ok: false, reason: 'not_found' };
	const imageFields = imageChange.kind === 'keep' ? {} : { imageKey: newImageKey };
	await database
		.update(products)
		.set({ ...input, ...imageFields, updatedAt: new Date() })
		.where(eq(products.id, productId));
	// The old photo is only deleted after the database no longer points to it.
	if (imageChange.kind !== 'keep' && before.imageKey) await deleteProductImage(before.imageKey);

	await recordAuditEvent(auditContext, {
		action: 'product.updated',
		entityType: 'product',
		entityId: productId,
		details: {
			priceFromHalalas: before.unitPriceHalalas,
			priceToHalalas: input.unitPriceHalalas,
			isActive: input.isActive,
			imageChange: imageChange.kind
		}
	});
	return { ok: true, productId };
}
