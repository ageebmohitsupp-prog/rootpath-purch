/**
 * Invoice hash chain (ZATCA "PIH" — Previous Invoice Hash).
 *
 * Each invoice stores the hash of the invoice issued before it, forming a
 * tamper-evident chain: editing any past invoice breaks every hash after it.
 *
 * NOTE: ZATCA Phase 2 (integration) additionally requires a UBL 2.1 XML
 * document, a cryptographic stamp with the taxpayer's CSID, and clearance via
 * the Fatoora API. Those need the seller's own ZATCA onboarding credentials;
 * this module keeps the data (UUID, ICV, PIH, hash) that step will need.
 */
import { sha256Base64 } from '../security/hashing';

/** ZATCA-defined PIH for the very first invoice: base64(sha256-hex("0")). */
export const INITIAL_PREVIOUS_INVOICE_HASH =
	'NWZlY2ViNjZmZmM4NmYzOGQ5NTI3ODZjNmQ2OTZjNzljMmRiYzIzOWRkNGU5MWI0NjcyOWQ3M2EyN2ZiNTdlOQ==';

export interface HashableInvoice {
	invoiceNumber: string;
	invoiceCounterValue: number;
	zatcaUuid: string;
	issuedAt: Date;
	sellerVatNumber: string;
	buyerVatNumber: string | null;
	subtotalHalalas: number;
	vatHalalas: number;
	totalHalalas: number;
	lineItems: { sku: string; quantity: number; unitPriceHalalas: number; lineTotalHalalas: number }[];
	previousInvoiceHash: string;
}

export function computeInvoiceHash(invoice: HashableInvoice): string {
	const canonicalRepresentation = JSON.stringify([
		invoice.invoiceNumber,
		invoice.invoiceCounterValue,
		invoice.zatcaUuid,
		invoice.issuedAt.toISOString(),
		invoice.sellerVatNumber,
		invoice.buyerVatNumber,
		invoice.subtotalHalalas,
		invoice.vatHalalas,
		invoice.totalHalalas,
		invoice.lineItems.map((line) => [line.sku, line.quantity, line.unitPriceHalalas, line.lineTotalHalalas]),
		invoice.previousInvoiceHash
	]);
	return sha256Base64(canonicalRepresentation);
}
