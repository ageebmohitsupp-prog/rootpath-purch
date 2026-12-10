import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { getProductForAdmin, listCategories, saveProduct, type ProductImageChange } from '#lib/server/services/productAdminService.ts';
import { deleteProductImage, MAX_PRODUCT_IMAGE_SIZE_BYTES, productImageUrl, PRODUCT_IMAGE_WIDTHS, storeProductImage } from '#lib/server/storage/productImageStorage.ts';
import { checkboxField, cleanText, optionalRiyalAmountField, parseFormSubmission, requiredText, riyalAmountField, uuidField } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

const NEW_PRODUCT_SEGMENT = 'new';

function readProductId(segment: string): string | null {
	if (segment === NEW_PRODUCT_SEGMENT) return null;
	const parsed = uuidField.safeParse(segment);
	if (!parsed.success) error(404, 'المنتج غير موجود');
	return parsed.data;
}

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:manage_products');
	const productId = readProductId(event.params.productId);
	const [categories, product] = await Promise.all([listCategories(), productId ? getProductForAdmin(productId) : null]);
	if (productId && !product) error(404, 'المنتج غير موجود');
	return {
		categories,
		product,
		productImageUrl: product?.imageKey ? productImageUrl(product.imageKey, PRODUCT_IMAGE_WIDTHS.large) : null,
		maxImageSizeMegabytes: MAX_PRODUCT_IMAGE_SIZE_BYTES / 1024 / 1024
	};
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
	isFeatured: checkboxField,
	removeImage: checkboxField
});

const IMAGE_UPLOAD_ERRORS = {
	too_large: `حجم الصورة أكبر من ${MAX_PRODUCT_IMAGE_SIZE_BYTES / 1024 / 1024} ميجابايت`,
	unsupported_type: 'الصيغ المقبولة: JPG أو PNG أو WebP',
	unreadable: 'تعذّرت قراءة الصورة، جرّبوا ملفاً آخر'
} as const;

export const actions: Actions = {
	save: async (event) => {
		requirePlatformStaff(event, 'admin:manage_products');
		const productId = readProductId(event.params.productId);
		const submission = await parseFormSubmission(event.request, productSchema);
		if (!submission.ok) return fail(400, { fieldErrors: submission.fieldErrors });

		let imageChange: ProductImageChange = { kind: submission.data.removeImage ? 'remove' : 'keep' };
		const uploadedImage = submission.formData.get('image');
		if (uploadedImage instanceof File && uploadedImage.size > 0) {
			const storedImage = await storeProductImage(uploadedImage);
			if (!storedImage.ok) return fail(400, { fieldErrors: { image: IMAGE_UPLOAD_ERRORS[storedImage.reason] } });
			imageChange = { kind: 'replace', newImageKey: storedImage.imageKey };
		}

		const { unitPrice, listPrice, removeImage: _removeImage, ...productFields } = submission.data;
		const result = await saveProduct(
			productId,
			{ ...productFields, unitPriceHalalas: unitPrice, listPriceHalalas: listPrice },
			imageChange,
			event.locals.auditContext
		);
		if (!result.ok) {
			// The save failed, so the just-uploaded photo is not referenced anywhere.
			if (imageChange.kind === 'replace') await deleteProductImage(imageChange.newImageKey);
			const fieldErrors: Record<string, string> =
				result.reason === 'duplicate_sku' ? { sku: 'رمز SKU مستخدم لمنتج آخر' } : { form: 'المنتج غير موجود' };
			return fail(400, { fieldErrors });
		}
		redirect(303, '/admin/products');
	}
};
