import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { getAccountStatement } from '#lib/server/services/statementService.ts';
import { readStatementPeriod } from './statementPeriod.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event, 'statement:view');
	const period = readStatementPeriod(event.url.searchParams);
	const statement = await getAccountStatement(currentUser.companyId, period.periodStart, period.periodEnd);
	return { statement, period: { fromDate: period.fromDate, toDate: period.toDate, periodKey: period.periodKey } };
};
