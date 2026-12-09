/** Streams a bank-transfer receipt to authorised staff. Every download is audited. */
import { error } from '@sveltejs/kit';
import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { recordAuditEvent } from '#lib/server/security/auditLog.ts';
import { getPaymentReceipt } from '#lib/server/services/paymentService.ts';
import { readReceiptFile } from '#lib/server/storage/receiptStorage.ts';
import { uuidField } from '#lib/server/validation.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	requirePlatformStaff(event, 'admin:review_payments');
	const paymentId = uuidField.safeParse(event.params.paymentId);
	if (!paymentId.success) error(404, { message: 'الإيصال غير موجود' });

	const receipt = await getPaymentReceipt(paymentId.data, null);
	if (!receipt?.receiptStorageKey || !receipt.receiptMimeType) error(404, { message: 'الإيصال غير موجود' });

	const fileBytes = await readReceiptFile(receipt.receiptStorageKey);
	await recordAuditEvent(event.locals.auditContext, {
		action: 'payment.receipt_downloaded',
		entityType: 'payment',
		entityId: receipt.id,
		companyId: receipt.companyId
	});

	const extension = receipt.receiptStorageKey.split('.').pop();
	return new Response(new Uint8Array(fileBytes), {
		headers: {
			'Content-Type': receipt.receiptMimeType,
			// Images and PDFs open inline; a strict sandbox CSP prevents any script inside a crafted file from running.
			'Content-Disposition': `inline; filename="${receipt.paymentNumber}.${extension}"`,
			'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
			'X-Content-Type-Options': 'nosniff',
			'Cache-Control': 'private, no-store'
		}
	});
};
