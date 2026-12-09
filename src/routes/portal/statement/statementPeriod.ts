import { addDays, toIsoDateString } from '#lib/shared/dates.ts';

export const STATEMENT_PERIODS = [
	{ key: '30d', labelAr: 'آخر 30 يوماً', days: 30 },
	{ key: '90d', labelAr: 'آخر 3 أشهر', days: 90 },
	{ key: '365d', labelAr: 'آخر سنة', days: 365 }
] as const;

export interface StatementPeriod {
	periodStart: Date;
	/** Exclusive end (start of the day after `toDate`). */
	periodEnd: Date;
	fromDate: string;
	toDate: string;
	periodKey: string;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Reads ?period=90d or ?from=YYYY-MM-DD&to=YYYY-MM-DD (Riyadh calendar days). */
export function readStatementPeriod(searchParams: URLSearchParams): StatementPeriod {
	const today = toIsoDateString(new Date());
	const fromParam = searchParams.get('from') ?? '';
	const toParam = searchParams.get('to') ?? '';

	let fromDate: string;
	let toDate: string;
	let periodKey: string;

	if (ISO_DATE_PATTERN.test(fromParam) && ISO_DATE_PATTERN.test(toParam) && fromParam <= toParam) {
		fromDate = fromParam;
		toDate = toParam > today ? today : toParam;
		periodKey = 'custom';
	} else {
		const preset = STATEMENT_PERIODS.find((period) => period.key === searchParams.get('period')) ?? STATEMENT_PERIODS[1];
		fromDate = toIsoDateString(addDays(new Date(), -preset.days));
		toDate = today;
		periodKey = preset.key;
	}

	return {
		periodStart: new Date(`${fromDate}T00:00:00+03:00`),
		periodEnd: addDays(new Date(`${toDate}T00:00:00+03:00`), 1),
		fromDate,
		toDate,
		periodKey
	};
}
