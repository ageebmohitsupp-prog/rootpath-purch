/**
 * Account statement (كشف حساب): opening balance, every debit/credit in the
 * period with a running balance, and the closing balance.
 * Positive balance = amount the company owes Rootpath.
 */
import { and, asc, eq, gte, lt, sql } from 'drizzle-orm';
import { database } from '../db/client';
import { ledgerEntries } from '../db/schema';

export interface StatementLine {
	id: number;
	entryDate: Date;
	entryType: 'invoice' | 'payment' | 'credit_note' | 'adjustment';
	referenceNumber: string;
	descriptionAr: string;
	debitHalalas: number;
	creditHalalas: number;
	runningBalanceHalalas: number;
	invoiceId: string | null;
}

export interface AccountStatement {
	periodStart: Date;
	periodEnd: Date;
	openingBalanceHalalas: number;
	lines: StatementLine[];
	totalDebitHalalas: number;
	totalCreditHalalas: number;
	closingBalanceHalalas: number;
}

export function buildStatementLines(
	openingBalanceHalalas: number,
	entries: Omit<StatementLine, 'runningBalanceHalalas'>[]
): Pick<AccountStatement, 'lines' | 'totalDebitHalalas' | 'totalCreditHalalas' | 'closingBalanceHalalas'> {
	let runningBalanceHalalas = openingBalanceHalalas;
	let totalDebitHalalas = 0;
	let totalCreditHalalas = 0;

	const lines = entries.map((entry) => {
		runningBalanceHalalas += entry.debitHalalas - entry.creditHalalas;
		totalDebitHalalas += entry.debitHalalas;
		totalCreditHalalas += entry.creditHalalas;
		return { ...entry, runningBalanceHalalas };
	});

	return { lines, totalDebitHalalas, totalCreditHalalas, closingBalanceHalalas: runningBalanceHalalas };
}

/** `periodEnd` is exclusive. */
export async function getAccountStatement(companyId: string, periodStart: Date, periodEnd: Date): Promise<AccountStatement> {
	const [opening] = await database
		.select({ balance: sql<string>`coalesce(sum(${ledgerEntries.debitHalalas} - ${ledgerEntries.creditHalalas}), 0)` })
		.from(ledgerEntries)
		.where(and(eq(ledgerEntries.companyId, companyId), lt(ledgerEntries.entryDate, periodStart)));

	const entries = await database
		.select({
			id: ledgerEntries.id,
			entryDate: ledgerEntries.entryDate,
			entryType: ledgerEntries.entryType,
			referenceNumber: ledgerEntries.referenceNumber,
			descriptionAr: ledgerEntries.descriptionAr,
			debitHalalas: ledgerEntries.debitHalalas,
			creditHalalas: ledgerEntries.creditHalalas,
			invoiceId: ledgerEntries.invoiceId
		})
		.from(ledgerEntries)
		.where(and(eq(ledgerEntries.companyId, companyId), gte(ledgerEntries.entryDate, periodStart), lt(ledgerEntries.entryDate, periodEnd)))
		.orderBy(asc(ledgerEntries.entryDate), asc(ledgerEntries.id));

	const openingBalanceHalalas = Number(opening.balance);
	return { periodStart, periodEnd, openingBalanceHalalas, ...buildStatementLines(openingBalanceHalalas, entries) };
}

export async function getCurrentBalance(companyId: string): Promise<number> {
	const [row] = await database
		.select({ balance: sql<string>`coalesce(sum(${ledgerEntries.debitHalalas} - ${ledgerEntries.creditHalalas}), 0)` })
		.from(ledgerEntries)
		.where(eq(ledgerEntries.companyId, companyId));
	return Number(row.balance);
}
