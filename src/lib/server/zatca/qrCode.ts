/**
 * ZATCA (Fatoora) e-invoice QR code.
 *
 * The QR content is a Base64-encoded TLV (Tag-Length-Value) byte sequence with
 * the five mandatory Phase-1 fields:
 *   1 Seller name · 2 Seller VAT number · 3 Invoice timestamp (ISO 8601)
 *   4 Invoice total including VAT · 5 VAT total
 */
import QRCode from 'qrcode-svg';

export interface ZatcaQrFields {
	sellerName: string;
	sellerVatNumber: string;
	issuedAt: Date;
	totalWithVat: string;
	vatTotal: string;
}

const enum ZatcaTlvTag {
	SellerName = 1,
	SellerVatNumber = 2,
	Timestamp = 3,
	TotalWithVat = 4,
	VatTotal = 5
}

function encodeTlvField(tag: ZatcaTlvTag, value: string): Buffer {
	const valueBytes = Buffer.from(value, 'utf8');
	if (valueBytes.length > 255) {
		throw new Error(`ZATCA TLV field ${tag} exceeds 255 bytes`);
	}
	return Buffer.concat([Buffer.from([tag, valueBytes.length]), valueBytes]);
}

export function buildZatcaQrPayload(fields: ZatcaQrFields): string {
	const timestampWithoutMilliseconds = fields.issuedAt.toISOString().replace(/\.\d{3}Z$/, 'Z');
	return Buffer.concat([
		encodeTlvField(ZatcaTlvTag.SellerName, fields.sellerName),
		encodeTlvField(ZatcaTlvTag.SellerVatNumber, fields.sellerVatNumber),
		encodeTlvField(ZatcaTlvTag.Timestamp, timestampWithoutMilliseconds),
		encodeTlvField(ZatcaTlvTag.TotalWithVat, fields.totalWithVat),
		encodeTlvField(ZatcaTlvTag.VatTotal, fields.vatTotal)
	]).toString('base64');
}

/** Decodes a payload back into tag → value; used by tests and for verification. */
export function decodeZatcaQrPayload(base64Payload: string): Map<number, string> {
	const bytes = Buffer.from(base64Payload, 'base64');
	const fieldsByTag = new Map<number, string>();
	let offset = 0;
	while (offset < bytes.length) {
		const tag = bytes[offset];
		const length = bytes[offset + 1];
		fieldsByTag.set(tag, bytes.subarray(offset + 2, offset + 2 + length).toString('utf8'));
		offset += 2 + length;
	}
	return fieldsByTag;
}

/** Renders the payload as a crisp inline SVG (no images, no client JavaScript). */
export function renderQrCodeSvg(payload: string, sizeInPixels = 148): string {
	return new QRCode({
		content: payload,
		padding: 0,
		width: sizeInPixels,
		height: sizeInPixels,
		color: '#0E3D33',
		background: 'transparent',
		ecl: 'M',
		join: true,
		container: 'svg-viewbox'
	}).svg();
}
