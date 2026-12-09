/**
 * Money helpers.
 *
 * All amounts are stored and calculated as INTEGER HALALAS (1 SAR = 100 halalas)
 * to avoid floating-point rounding errors on invoices. Convert to riyals only
 * when displaying.
 */

export type Halalas = number;

export const HALALAS_PER_RIYAL = 100;
export const VAT_RATE_PERCENT = 15;

export function riyalsToHalalas(riyals: number): Halalas {
	return Math.round(riyals * HALALAS_PER_RIYAL);
}

export function halalasToRiyals(amountInHalalas: Halalas): number {
	return amountInHalalas / HALALAS_PER_RIYAL;
}

/** VAT on a net amount, rounded half-up to the nearest halala. */
export function calculateVatHalalas(netAmountInHalalas: Halalas): Halalas {
	return Math.round((netAmountInHalalas * VAT_RATE_PERCENT) / 100);
}

export interface LineAmounts {
	lineSubtotalHalalas: Halalas;
	lineVatHalalas: Halalas;
	lineTotalHalalas: Halalas;
}

export function calculateLineAmounts(unitPriceHalalas: Halalas, quantity: number): LineAmounts {
	const lineSubtotalHalalas = unitPriceHalalas * quantity;
	const lineVatHalalas = calculateVatHalalas(lineSubtotalHalalas);
	return { lineSubtotalHalalas, lineVatHalalas, lineTotalHalalas: lineSubtotalHalalas + lineVatHalalas };
}

export interface DocumentTotals {
	subtotalHalalas: Halalas;
	vatHalalas: Halalas;
	totalHalalas: Halalas;
}

export function sumLineAmounts(lines: LineAmounts[]): DocumentTotals {
	return lines.reduce<DocumentTotals>(
		(totals, line) => ({
			subtotalHalalas: totals.subtotalHalalas + line.lineSubtotalHalalas,
			vatHalalas: totals.vatHalalas + line.lineVatHalalas,
			totalHalalas: totals.totalHalalas + line.lineTotalHalalas
		}),
		{ subtotalHalalas: 0, vatHalalas: 0, totalHalalas: 0 }
	);
}

const riyalFormatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compactRiyalFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** "12,345.50" — Latin digits for financial clarity, as in the approved design. */
export function formatHalalas(amountInHalalas: Halalas): string {
	return riyalFormatter.format(halalasToRiyals(amountInHalalas));
}

export function formatHalalasRounded(amountInHalalas: Halalas): string {
	return compactRiyalFormatter.format(halalasToRiyals(amountInHalalas));
}

/** Parses an admin-entered riyal amount like "1,250.75" into halalas, or null when invalid. */
export function parseRiyalInput(rawValue: string): Halalas | null {
	const normalized = rawValue.replace(/[,\s]/g, '').replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
	if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
	return riyalsToHalalas(Number(normalized));
}
