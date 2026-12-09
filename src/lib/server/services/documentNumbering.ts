/**
 * Human-readable document numbers backed by PostgreSQL sequences, so numbers
 * are unique and gap-safe even with many concurrent requests.
 */
import { sql } from 'drizzle-orm';
import type { DatabaseExecutor } from '../db/client';

type NumberedDocument = 'order' | 'invoice' | 'payment';

const SEQUENCE_BY_DOCUMENT: Record<NumberedDocument, string> = {
	order: 'order_number_seq',
	invoice: 'invoice_counter_seq',
	payment: 'payment_number_seq'
};

const PREFIX_BY_DOCUMENT: Record<NumberedDocument, string> = {
	order: 'ORD',
	invoice: 'INV',
	payment: 'PAY'
};

export async function nextSequenceValue(executor: DatabaseExecutor, documentType: NumberedDocument): Promise<number> {
	const sequenceName = SEQUENCE_BY_DOCUMENT[documentType];
	const rows = await executor.execute<{ value: string }>(sql`select nextval(${sequenceName}::regclass)::text as value`);
	return Number(rows[0].value);
}

export function formatDocumentNumber(documentType: NumberedDocument, sequenceValue: number, issuedAt = new Date()): string {
	return `${PREFIX_BY_DOCUMENT[documentType]}-${issuedAt.getUTCFullYear()}-${String(sequenceValue).padStart(6, '0')}`;
}

export async function generateDocumentNumber(executor: DatabaseExecutor, documentType: NumberedDocument): Promise<string> {
	return formatDocumentNumber(documentType, await nextSequenceValue(executor, documentType));
}
