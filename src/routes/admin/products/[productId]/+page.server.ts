import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { getProductForAdmin, listCategories, saveProduct } from '#lib/server/services/productAdminService.ts';
import { checkboxField, cleanText, optionalRiyalAmountField, parseFormSubmission, requiredText, riyalAmountField, uuidField } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

const NEW_PRODUCT_SEGMENT = 'new';

function readProductId(segment: string): string | null {
	if (segment === NEW_PRODUCT_SEGMENT) return null;
	const parsed = uuidField.safeParse(segment);
	if (!parsed.success) error(404, { message: 'المنتج غير موجود' });
	return parsed.data;
}

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:manage_products');
	const productId = readProductId(event.params.productId);
	const [categories, product] = await Promise.all([listCategories(), productId ? getProductForAdmin(productId) : null]);
	if (productId && !product) error(404, { message: 'المنتج غير موجود' });
	return { categories, product };
};

const productSchema = z.object({
	sku: requiredText(40).pipe(z.string().regex(/^[A-Z0-9-]+$/i, 'حروف إنجليزية وأرقام وشرطة فقط')).transform((sku) => sku.toUpperCase()),
	nameAr: requiredText(160),
	descriptionAr: cleanText(1000),
	categoryId: z.coerce.number().int().positive('اختاروا القسم'),
	unitLabelAr: requiredText(60),
	unitPrice: riyalAmountField.pipe(z.number().min(1, 'السعر مطلوب')),
	listPrice: optionalRiyalAmountField,
	isActive: checkboxField,
	isFeatured: checkboxField
});

export const actions: Actions = {
	save: async (event) => {
		requirePlatformStaff(event, 'admin:manage_products');
		const productId = readProductId(event.params.productId);
		const submission = await parseFormSubmission(event.request, productSchema);
		if (!submission.ok) return fail(400, { fieldErrors: submission.fieldErrors });

		const { unitPrice, listPrice, ...productFields } = submission.data;
		const result = await saveProduct(productId, { ...productFields, unitPriceHalalas: unitPrice, listPriceHalalas: listPrice }, event.locals.auditContext);
		if (!result.ok) {
			const fieldErrors: Record<string, string> =
				result.reason === 'duplicate_sku' ? { sku: 'رمز SKU مستخدم لمنتج آخر' } : { form: 'المنتج غير موجود' };
			return fail(400, { fieldErrors });
		}
		redirect(303, '/admin/products');
	}
};
