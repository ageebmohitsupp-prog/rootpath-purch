/**
 * The customer's browser lands here after Moyasar's payment page.
 * We ignore any status in the query string and ask Moyasar directly.
 */
import { error, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { database } from '#lib/server/db/client.ts';
import { payments } from '#lib/server/db/schema.ts';
import { synchroniseOnlinePayment } from '#lib/server/services/paymentService.ts';
import { uuidField } from '#lib/server/validation.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	const currentUser = requireCompanyUser(event);
	const paymentId = uuidField.safeParse(event.params.paymentId);
	if (!paymentId.success) error(404, { message: 'عملية الدفع غير موجودة' });

	const [payment] = await database
		.select({ id: payments.id })
		.from(payments)
		.where(and(eq(payments.id, paymentId.data), eq(payments.companyId, currentUser.companyId)));
	if (!payment) error(404, { message: 'عملية الدفع غير موجودة' });

	let outcome: 'completed' | 'pending' | 'failed';
	try {
		outcome = await synchroniseOnlinePayment(payment.id, event.locals.auditContext);
	} catch (synchronisationError) {
		console.error('[payments] return sync failed', { paymentId: payment.id, error: String(synchronisationError) });
		outcome = 'pending';
	}
	redirect(303, `/portal/invoices?payment=${outcome}`);
};
