import { describe, expect, it } from 'vitest';
import {
	calculateLineAmounts,
	calculateVatHalalas,
	halalasToRiyals,
	parseRiyalInput,
	riyalsToHalalas,
	sumLineAmounts
} from '../src/lib/shared/money';

describe('money helpers', () => {
	it('converts between riyals and halalas without floating-point drift', () => {
		expect(riyalsToHalalas(0.1 + 0.2)).toBe(30);
		expect(riyalsToHalalas(1234.56)).toBe(123456);
		expect(halalasToRiyals(123456)).toBe(1234.56);
	});

	it('calculates 15% VAT rounded half-up to the nearest halala', () => {
		expect(calculateVatHalalas(10000)).toBe(1500);
		expect(calculateVatHalalas(3)).toBe(0); // 0.45 → 0
		expect(calculateVatHalalas(10)).toBe(2); // 1.5 → 2
		expect(calculateVatHalalas(0)).toBe(0);
	});

	it('builds line amounts and sums document totals consistently', () => {
		const firstLine = calculateLineAmounts(4550, 3); // 45.50 × 3
		const secondLine = calculateLineAmounts(999, 7);
		expect(firstLine).toEqual({ lineSubtotalHalalas: 13650, lineVatHalalas: 2048, lineTotalHalalas: 15698 });

		const totals = sumLineAmounts([firstLine, secondLine]);
		expect(totals.subtotalHalalas).toBe(13650 + 6993);
		expect(totals.totalHalalas).toBe(totals.subtotalHalalas + totals.vatHalalas);
	});

	it('parses riyal input from forms, including Arabic digits and separators', () => {
		expect(parseRiyalInput('150,000')).toBe(15_000_000);
		expect(parseRiyalInput('١٢٫٥')).toBeNull(); // Arabic decimal mark is not accepted
		expect(parseRiyalInput('١٢٣')).toBe(12300);
		expect(parseRiyalInput('12.345')).toBeNull();
		expect(parseRiyalInput('-5')).toBeNull();
		expect(parseRiyalInput('abc')).toBeNull();
	});
});
