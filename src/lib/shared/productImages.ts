/** Public URLs of product photos (shared by server and browser code). */
export const PRODUCT_IMAGE_WIDTHS = { small: 400, large: 800 } as const;
export type ProductImageWidth = (typeof PRODUCT_IMAGE_WIDTHS)[keyof typeof PRODUCT_IMAGE_WIDTHS];

export function productImageUrl(imageKey: string, width: ProductImageWidth = PRODUCT_IMAGE_WIDTHS.small): string {
	return `/media/products/${imageKey}-${width}.webp`;
}
