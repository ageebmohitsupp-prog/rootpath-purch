import { error } from '@sveltejs/kit';
import { requireCompanyUser } from '#lib/server/auth/guards.ts';
import { getInvoiceDetails } from '#lib/server/services/invoiceService.ts';
import { uuidField } from '#lib/server/validation.ts';
import { renderQrCodeSvg } from '#lib/server/zatca/qrCode.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireCompanyUser(event, 'invoices:view');
	const invoiceId = uuidField.safeParse(event.params.invoiceId);
	if (!invoiceId.success) error(404, { message: 'الفاتورة غير موجودة' });

	const invoice = await getInvoiceDetails(invoiceId.data, currentUser.companyId);
	if (!invoice) error(404, { message: 'الفاتورة غير موجودة' });

	return { invoice, qrCodeSvg: renderQrCodeSvg(invoice.zatcaQrPayload) };
};
