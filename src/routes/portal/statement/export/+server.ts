/** Account statement as CSV (opens directly in Excel, with Arabic preserved via UTF-8 BOM). */
import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { getAccountStatement } from '#lib/server/services/statementService.ts';
import { formatNumericDate } from '#lib/shared/dates.ts';
import { halalasToRiyals } from '#lib/shared/money.ts';
import { readStatementPeriod } from '../statementPeriod.ts';
import type { RequestHandler } from './$types';

/** Quotes a CSV cell and neutralises spreadsheet formula injection (=, +, -, @). */
function toCsvCell(value: string | number): string {
	let text = String(value);
	if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
	return `"${text.replaceAll('"', '""')}"`;
}

export const GET: RequestHandler = async (event) => {
	const currentUser = requireCompanyUser(event, 'statement:view');
	const period = readStatementPeriod(event.url.searchParams);
	const statement = await getAccountStatement(currentUser.companyId, period.periodStart, period.periodEnd);

	const amount = (halalas: number) => (halalas === 0 ? '' : halalasToRiyals(halalas).toFixed(2));
	const rows: (string | number)[][] = [
		['التاريخ', 'المرجع', 'البيان', 'مدين', 'دائن', 'الرصيد'],
		[period.fromDate, '', 'رصيد افتتاحي', '', '', halalasToRiyals(statement.openingBalanceHalalas).toFixed(2)],
		...statement.lines.map((line) => [
			formatNumericDate(line.entryDate),
			line.referenceNumber,
			line.descriptionAr,
			amount(line.debitHalalas),
			amount(line.creditHalalas),
			halalasToRiyals(line.runningBalanceHalalas).toFixed(2)
		]),
		['', '', 'الإجمالي / الرصيد الختامي', amount(statement.totalDebitHalalas), amount(statement.totalCreditHalalas), halalasToRiyals(statement.closingBalanceHalalas).toFixed(2)]
	];

	const csvContent = '﻿' + rows.map((row) => row.map(toCsvCell).join(',')).join('\r\n');
	return new Response(csvContent, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="rootpath-statement-${period.fromDate}-to-${period.toDate}.csv"`,
			'Cache-Control': 'private, no-store'
		}
	});
};
