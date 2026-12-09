const SAUDI_TIME_ZONE = 'Asia/Riyadh';

const arabicDateFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
	timeZone: SAUDI_TIME_ZONE,
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});

const numericDateFormatter = new Intl.DateTimeFormat('en-CA', {
	timeZone: SAUDI_TIME_ZONE,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit'
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-CA', {
	timeZone: SAUDI_TIME_ZONE,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hour12: false
});

/** "8 ديسمبر 2026" */
export function formatArabicDate(date: Date | string): string {
	return arabicDateFormatter.format(new Date(date));
}

/** "2026/12/08" */
export function formatNumericDate(date: Date | string): string {
	return numericDateFormatter.format(new Date(date)).replaceAll('-', '/');
}

/** "2026/12/08 14:30" */
export function formatDateTime(date: Date | string): string {
	return dateTimeFormatter.format(new Date(date)).replace(',', '').replaceAll('-', '/');
}

export function addDays(date: Date, numberOfDays: number): Date {
	const result = new Date(date);
	result.setUTCDate(result.getUTCDate() + numberOfDays);
	return result;
}

export function daysBetween(fromDate: Date, toDate: Date): number {
	const millisecondsPerDay = 86_400_000;
	return Math.floor((toDate.getTime() - fromDate.getTime()) / millisecondsPerDay);
}

/** YYYY-MM-DD in Riyadh time, used for date inputs and SQL date columns. */
export function toIsoDateString(date: Date): string {
	return numericDateFormatter.format(date);
}
