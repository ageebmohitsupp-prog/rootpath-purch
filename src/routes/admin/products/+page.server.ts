import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { listAllProductsForAdmin } from '#lib/server/services/productAdminService.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:manage_products');
	return { products: await listAllProductsForAdmin() };
};
