/**
 * Moyasar hosted-invoice integration.
 *
 * Card data never touches our servers: the customer pays on Moyasar's
 * PCI-DSS page (mada, Visa, Mastercard, Apple Pay). We never trust the browser
 * redirect or the webhook body on its own; the payment status is always
 * re-read from Moyasar's API with our secret key before money is recorded.
 */
import { z } from 'zod';
import { appConfig } from '../config';

const MOYASAR_API_BASE_URL = 'https://api.moyasar.com/v1';
const REQUEST_TIMEOUT_MS = 15_000;

const moyasarInvoiceSchema = z.object({
	id: z.string(),
	status: z.string(),
	amount: z.number().int(),
	currency: z.string(),
	url: z.string().url(),
	metadata: z.record(z.string(), z.unknown()).nullish(),
	payments: z.array(z.object({ id: z.string(), status: z.string() })).nullish()
});

export type MoyasarInvoice = z.infer<typeof moyasarInvoiceSchema>;

export function isOnlinePaymentEnabled(): boolean {
	return Boolean(appConfig.MOYASAR_SECRET_KEY);
}

async function callMoyasarApi(path: string, init: RequestInit = {}): Promise<unknown> {
	const secretKey = appConfig.MOYASAR_SECRET_KEY;
	if (!secretKey) throw new Error('Online payments are not configured (MOYASAR_SECRET_KEY is empty).');

	const response = await fetch(`${MOYASAR_API_BASE_URL}${path}`, {
		...init,
		headers: {
			Authorization: `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
			...init.headers
		},
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
	});

	if (!response.ok) {
		// The response body may echo request data; log only the status code.
		throw new Error(`Moyasar API ${path} failed with HTTP ${response.status}`);
	}
	return response.json();
}

export async function createHostedInvoice(input: {
	amountHalalas: number;
	description: string;
	paymentId: string;
	successUrl: string;
	backUrl: string;
	callbackUrl: string;
}): Promise<MoyasarInvoice> {
	const responseBody = await callMoyasarApi('/invoices', {
		method: 'POST',
		body: JSON.stringify({
			amount: input.amountHalalas,
			currency: 'SAR',
			description: input.description.slice(0, 250),
			success_url: input.successUrl,
			back_url: input.backUrl,
			callback_url: input.callbackUrl,
			metadata: { rootpath_payment_id: input.paymentId }
		})
	});
	return moyasarInvoiceSchema.parse(responseBody);
}

export async function fetchHostedInvoice(gatewayInvoiceId: string): Promise<MoyasarInvoice> {
	if (!/^[a-zA-Z0-9-]{1,64}$/.test(gatewayInvoiceId)) throw new Error('Invalid gateway invoice id');
	return moyasarInvoiceSchema.parse(await callMoyasarApi(`/invoices/${gatewayInvoiceId}`));
}

export const moyasarWebhookSchema = z.object({
	id: z.string(),
	type: z.string(),
	secret_token: z.string().optional(),
	data: z.object({ id: z.string(), invoice_id: z.string().nullish(), status: z.string().optional() }).passthrough()
});
