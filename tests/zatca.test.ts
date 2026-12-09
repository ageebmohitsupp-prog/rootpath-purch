import { describe, expect, it } from 'vitest';
import { buildZatcaQrPayload, decodeZatcaQrPayload, renderQrCodeSvg } from '../src/lib/server/zatca/qrCode';
import { computeInvoiceHash, INITIAL_PREVIOUS_INVOICE_HASH, type HashableInvoice } from '../src/lib/server/zatca/invoiceHash';

describe('ZATCA QR code (Phase 1 TLV)', () => {
	const qrFields = {
		sellerName: 'روت باث',
		sellerVatNumber: '310122393500003',
		issuedAt: new Date('2026-12-09T10:15:30.123Z'),
		totalWithVat: '1150.00',
		vatTotal: '150.00'
	};

	it('round-trips all five mandatory tags', () => {
		const decodedFields = decodeZatcaQrPayload(buildZatcaQrPayload(qrFields));
		expect(decodedFields.get(1)).toBe('روت باث');
		expect(decodedFields.get(2)).toBe('310122393500003');
		expect(decodedFields.get(3)).toBe('2026-12-09T10:15:30Z');
		expect(decodedFields.get(4)).toBe('1150.00');
		expect(decodedFields.get(5)).toBe('150.00');
	});

	it('uses UTF-8 byte length (not character count) for Arabic values', () => {
		const payloadBytes = Buffer.from(buildZatcaQrPayload(qrFields), 'base64');
		expect(payloadBytes[0]).toBe(1);
		expect(payloadBytes[1]).toBe(Buffer.byteLength('روت باث', 'utf8'));
	});

	it('rejects values longer than 255 bytes', () => {
		expect(() => buildZatcaQrPayload({ ...qrFields, sellerName: 'x'.repeat(256) })).toThrow();
	});

	it('renders an inline SVG', () => {
		expect(renderQrCodeSvg(buildZatcaQrPayload(qrFields))).toContain('<svg');
	});
});

describe('invoice hash chain', () => {
	const baseInvoice: HashableInvoice = {
		invoiceNumber: 'INV-2026-000001',
		invoiceCounterValue: 1,
		zatcaUuid: '7c9f0c64-2b5e-4c34-9f7e-0f6d1b8a3e21',
		issuedAt: new Date('2026-12-09T10:00:00Z'),
		sellerVatNumber: '310122393500003',
		buyerVatNumber: null,
		subtotalHalalas: 100000,
		vatHalalas: 15000,
		totalHalalas: 115000,
		lineItems: [{ sku: 'OFF-001', quantity: 10, unitPriceHalalas: 10000, lineTotalHalalas: 115000 }],
		previousInvoiceHash: INITIAL_PREVIOUS_INVOICE_HASH
	};

	it('is deterministic', () => {
		expect(computeInvoiceHash(baseInvoice)).toBe(computeInvoiceHash({ ...baseInvoice }));
	});

	it('changes when any amount or the previous hash changes (tamper evidence)', () => {
		const originalHash = computeInvoiceHash(baseInvoice);
		expect(computeInvoiceHash({ ...baseInvoice, totalHalalas: 115001 })).not.toBe(originalHash);
		expect(computeInvoiceHash({ ...baseInvoice, previousInvoiceHash: originalHash })).not.toBe(originalHash);
	});
});
