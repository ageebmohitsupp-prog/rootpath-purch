import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { getAdminOverview } from '#lib/server/services/adminOverviewService.ts';
import { roleHasPermission } from '#lib/shared/roles.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const staffUser = requirePlatformStaff(event);
	const overview = await getAdminOverview();
	return {
		staffUser: { fullName: staffUser.fullName, role: staffUser.role },
		staffPermissions: {
			canManageCompanies: roleHasPermission(staffUser.role, 'admin:manage_companies'),
			canManageProducts: roleHasPermission(staffUser.role, 'admin:manage_products'),
			canManageCreditLimits: roleHasPermission(staffUser.role, 'admin:manage_credit_limits')
		},
		overview
	};
};
