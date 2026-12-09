import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { listCompaniesWithBalances } from '#lib/server/services/companyAdminService.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:manage_companies');
	const companies = await listCompaniesWithBalances();
	return { companies: companies.map((company) => ({ ...company, outstandingHalalas: Number(company.outstandingHalalas) })) };
};
