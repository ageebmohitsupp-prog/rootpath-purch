/**
 * Credit line calculations.
 *
 *   used      = unpaid balance of issued invoices + orders waiting for approval (on account)
 *   available = credit limit − used   (never below zero)
 */
import { and, eq, inArray, sql } from 'drizzle-orm';
import { database, type DatabaseExecutor } from '../db/client';
import { companies, invoices, orders } from '../db/schema';

export interface CreditSummary {
	creditLimitHalalas: number;
	outstandingInvoicesHalalas: number;
	reservedForPendingOrdersHalalas: number;
	usedHalalas: number;
	availableHalalas: number;
	usedPercent: number;
	paymentTermDays: number;
}

export function calculateCreditSummary(input: {
	creditLimitHalalas: number;
	outstandingInvoicesHalalas: number;
	reservedForPendingOrdersHalalas: number;
	paymentTermDays: number;
}): CreditSummary {
	const usedHalalas = input.outstandingInvoicesHalalas + input.reservedForPendingOrdersHalalas;
	const availableHalalas = Math.max(0, input.creditLimitHalalas - usedHalalas);
	const usedPercent = input.creditLimitHalalas > 0 ? Math.min(100, Math.round((usedHalalas / input.creditLimitHalalas) * 100)) : 0;
	return { ...input, usedHalalas, availableHalalas, usedPercent };
}

export async function getCreditSummary(companyId: string, executor: DatabaseExecutor = database): Promise<CreditSummary> {
	const [company] = await executor
		.select({ creditLimitHalalas: companies.creditLimitHalalas, paymentTermDays: companies.paymentTermDays })
		.from(companies)
		.where(eq(companies.id, companyId));
	if (!company) throw new Error(`Company ${companyId} not found`);

	const [invoiceTotals] = await executor
		.select({
			outstanding: sql<string>`coalesce(sum(${invoices.totalHalalas} - ${invoices.amountPaidHalalas}), 0)`
		})
		.from(invoices)
		.where(and(eq(invoices.companyId, companyId), inArray(invoices.status, ['unpaid', 'partially_paid'])));

	const [reservedTotals] = await executor
		.select({ reserved: sql<string>`coalesce(sum(${orders.totalHalalas}), 0)` })
		.from(orders)
		.where(
			and(eq(orders.companyId, companyId), eq(orders.status, 'pending_approval'), eq(orders.paymentMethod, 'on_account'))
		);

	return calculateCreditSummary({
		creditLimitHalalas: company.creditLimitHalalas,
		outstandingInvoicesHalalas: Number(invoiceTotals.outstanding),
		reservedForPendingOrdersHalalas: Number(reservedTotals.reserved),
		paymentTermDays: company.paymentTermDays
	});
}

/**
 * Locks the company row for the rest of the transaction. Every operation that
 * changes credit usage takes this lock first, so two simultaneous orders can
 * never both spend the same available credit.
 */
export async function lockCompanyForCreditChange(executor: DatabaseExecutor, companyId: string) {
	const [lockedCompany] = await executor.select().from(companies).where(eq(companies.id, companyId)).for('update');
	if (!lockedCompany) throw new Error(`Company ${companyId} not found`);
	return lockedCompany;
}
