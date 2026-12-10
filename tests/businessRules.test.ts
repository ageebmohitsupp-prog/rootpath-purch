import { describe, expect, it } from 'vitest';
import { calculateCreditSummary } from '../src/lib/server/services/creditService';
import { decideInitialOrderStatus } from '../src/lib/server/services/orderService';
import { calculateAgingBuckets } from '../src/lib/server/services/invoiceService';
import { buildStatementLines } from '../src/lib/server/services/statementService';

describe('credit summary', () => {
	it('counts outstanding invoices and pending orders as used credit', () => {
		const summary = calculateCreditSummary({
			creditLimitHalalas: 15_000_000,
			outstandingInvoicesHalalas: 6_000_000,
			reservedForPendingOrdersHalalas: 1_500_000,
			paymentTermDays: 30
		});
		expect(summary.usedHalalas).toBe(7_500_000);
		expect(summary.availableHalalas).toBe(7_500_000);
		expect(summary.usedPercent).toBe(50);
	});

	it('never reports negative availability or more than 100% used', () => {
		const summary = calculateCreditSummary({
			creditLimitHalalas: 100,
			outstandingInvoicesHalalas: 500,
			reservedForPendingOrdersHalalas: 0,
			paymentTermDays: 30
		});
		expect(summary.availableHalalas).toBe(0);
		expect(summary.usedPercent).toBe(100);
	});

	it('handles a zero credit limit', () => {
		const summary = calculateCreditSummary({ creditLimitHalalas: 0, outstandingInvoicesHalalas: 0, reservedForPendingOrdersHalalas: 0, paymentTermDays: 0 });
		expect(summary.usedPercent).toBe(0);
	});
});

describe('initial order status', () => {
	const baseOrder = { paymentMethod: 'on_account' as const, orderTotalHalalas: 2_500_000, approvalThresholdHalalas: 2_000_000, placedByUserCanApprove: false };

	it('sends orders above the threshold to approval when the buyer cannot approve', () => {
		expect(decideInitialOrderStatus(baseOrder)).toBe('pending_approval');
	});

	it('confirms when the placer can approve, or the order is within the threshold', () => {
		expect(decideInitialOrderStatus({ ...baseOrder, placedByUserCanApprove: true })).toBe('confirmed');
		expect(decideInitialOrderStatus({ ...baseOrder, orderTotalHalalas: 2_000_000 })).toBe('confirmed');
		expect(decideInitialOrderStatus({ ...baseOrder, approvalThresholdHalalas: null })).toBe('confirmed');
	});

	it('waits for payment on pay-now orders', () => {
		expect(decideInitialOrderStatus({ ...baseOrder, paymentMethod: 'pay_now', placedByUserCanApprove: true })).toBe('awaiting_payment');
	});
});

describe('invoice aging buckets', () => {
	it('groups outstanding amounts by days overdue', () => {
		const buckets = calculateAgingBuckets([
			{ outstandingHalalas: 100, daysOverdue: 0 },
			{ outstandingHalalas: 200, daysOverdue: 30 },
			{ outstandingHalalas: 300, daysOverdue: 31 },
			{ outstandingHalalas: 400, daysOverdue: 60 },
			{ outstandingHalalas: 500, daysOverdue: 61 }
		]);
		expect(buckets).toEqual({
			notYetDueHalalas: 100,
			overdue1To30Halalas: 200,
			overdue31To60Halalas: 700,
			overdueOver60Halalas: 500,
			totalOutstandingHalalas: 1500
		});
	});
});

describe('account statement', () => {
	it('computes a running balance from the opening balance', () => {
		const baseEntry = { entryDate: new Date('2026-12-01'), descriptionAr: '', invoiceId: null };
		const statement = buildStatementLines(1000, [
			{ ...baseEntry, id: 1, entryType: 'invoice', referenceNumber: 'INV-1', debitHalalas: 5000, creditHalalas: 0 },
			{ ...baseEntry, id: 2, entryType: 'payment', referenceNumber: 'PAY-1', debitHalalas: 0, creditHalalas: 4000 }
		]);
		expect(statement.lines.map((line) => line.runningBalanceHalalas)).toEqual([6000, 2000]);
		expect(statement.totalDebitHalalas).toBe(5000);
		expect(statement.totalCreditHalalas).toBe(4000);
		expect(statement.closingBalanceHalalas).toBe(2000);
	});
});
