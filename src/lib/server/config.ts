/**
 * Central, validated runtime configuration.
 * Every environment variable the server reads is declared here, so a missing
 * or malformed value fails fast at startup instead of at the first request.
 */
import { building } from '$app/env';
import { z } from 'zod';

const optionalString = z
	.string()
	.optional()
	.transform((value) => (value && value.trim() !== '' ? value.trim() : undefined));

const configSchema = z.object({
	NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
	ORIGIN: z.url().default('http://localhost:5173'),
	DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
	DATABASE_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
	UPLOAD_DIRECTORY: z.string().min(1).default('./storage/uploads'),

	SELLER_LEGAL_NAME: z.string().min(1).default('Rootpath'),
	SELLER_VAT_NUMBER: z.string().regex(/^3\d{13}3$/, 'Saudi VAT numbers are 15 digits, starting and ending with 3').default('300000000000003'),
	SELLER_COMMERCIAL_REGISTRATION: z.string().default('—'),
	SELLER_ADDRESS: z.string().default('المملكة العربية السعودية'),
	BANK_NAME: z.string().default('[اسم البنك]'),
	BANK_ACCOUNT_HOLDER: z.string().default('Rootpath'),
	BANK_IBAN: z.string().default('SA0000000000000000000000'),

	MOYASAR_SECRET_KEY: optionalString,
	MOYASAR_WEBHOOK_SECRET: optionalString
});

export type AppConfig = z.infer<typeof configSchema>;

/** Lets `vite build` analyse server modules without production secrets present. */
const BUILD_TIME_PLACEHOLDERS = { DATABASE_URL: 'postgres://build-time-placeholder@127.0.0.1:1/none' };

function loadConfig(): AppConfig {
	const environment = building ? { ...BUILD_TIME_PLACEHOLDERS, ...process.env } : process.env;
	const parsed = configSchema.safeParse(environment);
	if (!parsed.success) {
		const problems = parsed.error.issues.map((issue) => `  • ${issue.path.join('.')}: ${issue.message}`);
		throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
	}
	return parsed.data;
}

export const appConfig: AppConfig = loadConfig();

export const isProduction = appConfig.NODE_ENV === 'production';

export const sellerIdentity = {
	legalName: appConfig.SELLER_LEGAL_NAME,
	vatNumber: appConfig.SELLER_VAT_NUMBER,
	commercialRegistration: appConfig.SELLER_COMMERCIAL_REGISTRATION,
	address: appConfig.SELLER_ADDRESS
} as const;

export const bankTransferDetails = {
	bankName: appConfig.BANK_NAME,
	accountHolder: appConfig.BANK_ACCOUNT_HOLDER,
	iban: appConfig.BANK_IBAN
} as const;
