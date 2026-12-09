/**
 * Moyasar webhook. Acts only as a trigger: the body is never trusted for
 * amounts or status. We verify the shared secret token, then re-read the
 * payment from Moyasar's API (see `synchroniseOnlinePayment`).
 */
import { json } from '@sveltejs/kit';
import { appConfig } from '#lib/server/config.ts';
import { moyasarWebhookSchema } from '#lib/server/payments/moyasarGateway.ts';
import { safeEqual } from '#lib/server/security/hashing.ts';
import { findPaymentIdByGatewayInvoiceId, synchroniseOnlinePayment } from '#lib/server/services/paymentService.ts';
import type { RequestHandler } from './$types';

const MAX_WEBHOOK_BODY_BYTES = 64 * 1024;

export const POST: RequestHandler = async ({ request, locals }) => {
	const expectedSecret = appConfig.MOYASAR_WEBHOOK_SECRET;
	if (!expectedSecret) return json({ error: 'webhook disabled' }, { status: 503 });

	const contentLength = Number(request.headers.get('content-length') ?? 0);
	if (contentLength > MAX_WEBHOOK_BODY_BYTES) return json({ error: 'payload too large' }, { status: 413 });

	const parsedBody = moyasarWebhookSchema.safeParse(await request.json().catch(() => null));
	if (!parsedBody.success) return json({ error: 'invalid payload' }, { status: 400 });

	if (!parsedBody.data.secret_token || !safeEqual(parsedBody.data.secret_token, expectedSecret)) {
		return json({ error: 'unauthorized' }, { status: 401 });
	}

	const gatewayInvoiceId = parsedBody.data.data.invoice_id;
	if (!gatewayInvoiceId) return json({ received: true });

	const paymentId = await findPaymentIdByGatewayInvoiceId(gatewayInvoiceId);
	if (!paymentId) return json({ received: true });

	try {
		const outcome = await synchroniseOnlinePayment(paymentId, { ...locals.auditContext, actor: null });
		return json({ received: true, outcome });
	} catch (synchronisationError) {
		console.error('[payments] webhook sync failed', { paymentId, error: String(synchronisationError) });
		// 5xx makes Moyasar retry later.
		return json({ error: 'temporary failure' }, { status: 503 });
	}
};
