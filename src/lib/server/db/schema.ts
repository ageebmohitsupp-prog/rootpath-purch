/**
 * Database schema (PostgreSQL, via Drizzle ORM).
 *
 * Conventions:
 *  • Money columns end in `Halalas` and hold integers (1 SAR = 100 halalas).
 *  • Snapshot columns copy data at the moment of sale so that past invoices
 *    never change when a product or company is edited later.
 */
import { sql } from 'drizzle-orm';
import {
	bigint,
	bigserial,
	boolean,
	date,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	serial,
	text,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';
import { USER_ROLES } from '../../shared/roles';

const halalas = (columnName: string) => bigint(columnName, { mode: 'number' });
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

// ─── Enums ──────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum('user_role', USER_ROLES);
export const companyStatusEnum = pgEnum('company_status', ['active', 'suspended']);
export const accountRequestStatusEnum = pgEnum('account_request_status', ['pending', 'approved', 'rejected']);
export const expectedMonthlyVolumeEnum = pgEnum('expected_monthly_volume', [
	'under_20k',
	'20k_50k',
	'50k_150k',
	'over_150k'
]);
export const orderStatusEnum = pgEnum('order_status', [
	'pending_approval',
	'awaiting_payment',
	'confirmed',
	'out_for_delivery',
	'delivered',
	'rejected',
	'cancelled'
]);
export const orderPaymentMethodEnum = pgEnum('order_payment_method', ['on_account', 'pay_now']);
export const invoiceStatusEnum = pgEnum('invoice_status', ['unpaid', 'partially_paid', 'paid', 'void']);
export const paymentMethodEnum = pgEnum('payment_method', ['card_online', 'bank_transfer']);
export const paymentStatusEnum = pgEnum('payment_status', [
	'initiated',
	'pending_review',
	'completed',
	'failed',
	'rejected'
]);
export const paymentPurposeEnum = pgEnum('payment_purpose', ['invoice_settlement', 'order_prepayment']);
export const ledgerEntryTypeEnum = pgEnum('ledger_entry_type', ['invoice', 'payment', 'credit_note', 'adjustment']);

// ─── Companies & users ──────────────────────────────────────────────────────

export const companies = pgTable('companies', {
	id: uuid('id').primaryKey().defaultRandom(),
	legalName: text('legal_name').notNull(),
	commercialRegistrationNumber: text('commercial_registration_number').notNull().unique(),
	vatNumber: text('vat_number'),
	city: text('city').notNull().default(''),
	addressLine: text('address_line').notNull().default(''),
	creditLimitHalalas: halalas('credit_limit_halalas').notNull().default(0),
	paymentTermDays: integer('payment_term_days').notNull().default(30),
	/** Orders above this total need approval by the company's finance role. Null = never. */
	approvalThresholdHalalas: halalas('approval_threshold_halalas'),
	status: companyStatusEnum('status').notNull().default('active'),
	createdAt: createdAt()
});

export const users = pgTable(
	'users',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		companyId: uuid('company_id').references(() => companies.id, { onDelete: 'restrict' }),
		fullName: text('full_name').notNull(),
		/** Always stored lower-cased and trimmed. */
		email: text('email').notNull(),
		phone: text('phone'),
		passwordHash: text('password_hash').notNull(),
		role: userRoleEnum('role').notNull(),
		isActive: boolean('is_active').notNull().default(true),
		failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
		lockedUntil: timestamp('locked_until', { withTimezone: true }),
		lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
		passwordChangedAt: timestamp('password_changed_at', { withTimezone: true }).notNull().defaultNow(),
		createdAt: createdAt()
	},
	(table) => [uniqueIndex('users_email_unique').on(table.email), index('users_company_idx').on(table.companyId)]
);

export const sessions = pgTable(
	'sessions',
	{
		/** SHA-256 of the session token. The raw token only ever lives in the user's cookie. */
		tokenHash: text('token_hash').primaryKey(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		absoluteExpiresAt: timestamp('absolute_expires_at', { withTimezone: true }).notNull(),
		ipAddress: text('ip_address'),
		userAgent: text('user_agent'),
		createdAt: createdAt()
	},
	(table) => [index('sessions_user_idx').on(table.userId), index('sessions_expiry_idx').on(table.expiresAt)]
);

export const accountRequests = pgTable('account_requests', {
	id: uuid('id').primaryKey().defaultRandom(),
	companyName: text('company_name').notNull(),
	commercialRegistrationNumber: text('commercial_registration_number').notNull(),
	contactName: text('contact_name').notNull(),
	phone: text('phone').notNull(),
	email: text('email').notNull(),
	expectedMonthlyVolume: expectedMonthlyVolumeEnum('expected_monthly_volume').notNull(),
	status: accountRequestStatusEnum('status').notNull().default('pending'),
	reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id),
	reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
	createdCompanyId: uuid('created_company_id').references(() => companies.id),
	ipAddress: text('ip_address'),
	createdAt: createdAt()
});

// ─── Catalog ────────────────────────────────────────────────────────────────

export const productCategories = pgTable('product_categories', {
	id: serial('id').primaryKey(),
	slug: text('slug').notNull().unique(),
	nameAr: text('name_ar').notNull(),
	descriptionAr: text('description_ar').notNull().default(''),
	sortOrder: integer('sort_order').notNull().default(0)
});

export const products = pgTable(
	'products',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		sku: text('sku').notNull().unique(),
		nameAr: text('name_ar').notNull(),
		descriptionAr: text('description_ar').notNull().default(''),
		categoryId: integer('category_id')
			.notNull()
			.references(() => productCategories.id),
		unitLabelAr: text('unit_label_ar').notNull(),
		/** Contract price BEFORE VAT. */
		unitPriceHalalas: halalas('unit_price_halalas').notNull(),
		/** Optional market price shown struck-through. */
		listPriceHalalas: halalas('list_price_halalas'),
		/** Random id of the uploaded photo (files: products/<key>-400.webp and -800.webp). Null → category illustration. */
		imageKey: text('image_key'),
		isActive: boolean('is_active').notNull().default(true),
		isFeatured: boolean('is_featured').notNull().default(false),
		createdAt: createdAt(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('products_category_idx').on(table.categoryId)]
);

export const cartItems = pgTable(
	'cart_items',
	{
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		productId: uuid('product_id')
			.notNull()
			.references(() => products.id, { onDelete: 'cascade' }),
		quantity: integer('quantity').notNull(),
		addedAt: createdAt()
	},
	(table) => [primaryKey({ columns: [table.userId, table.productId] })]
);

// ─── Orders ─────────────────────────────────────────────────────────────────

export const orders = pgTable(
	'orders',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		orderNumber: text('order_number').notNull().unique(),
		companyId: uuid('company_id')
			.notNull()
			.references(() => companies.id),
		placedByUserId: uuid('placed_by_user_id')
			.notNull()
			.references(() => users.id),
		status: orderStatusEnum('status').notNull(),
		paymentMethod: orderPaymentMethodEnum('payment_method').notNull(),
		purchaseOrderReference: text('purchase_order_reference'),
		deliveryAddress: text('delivery_address').notNull(),
		notes: text('notes'),
		subtotalHalalas: halalas('subtotal_halalas').notNull(),
		vatHalalas: halalas('vat_halalas').notNull(),
		totalHalalas: halalas('total_halalas').notNull(),
		decidedByUserId: uuid('decided_by_user_id').references(() => users.id),
		decidedAt: timestamp('decided_at', { withTimezone: true }),
		createdAt: createdAt()
	},
	(table) => [index('orders_company_idx').on(table.companyId, table.createdAt)]
);

export const orderItems = pgTable('order_items', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	orderId: uuid('order_id')
		.notNull()
		.references(() => orders.id, { onDelete: 'cascade' }),
	productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
	productNameSnapshot: text('product_name_snapshot').notNull(),
	skuSnapshot: text('sku_snapshot').notNull(),
	unitLabelSnapshot: text('unit_label_snapshot').notNull(),
	unitPriceHalalas: halalas('unit_price_halalas').notNull(),
	quantity: integer('quantity').notNull(),
	lineSubtotalHalalas: halalas('line_subtotal_halalas').notNull(),
	lineVatHalalas: halalas('line_vat_halalas').notNull(),
	lineTotalHalalas: halalas('line_total_halalas').notNull()
});

// ─── Invoices (ZATCA) ───────────────────────────────────────────────────────

export interface PartySnapshot {
	legalName: string;
	vatNumber: string | null;
	commercialRegistration: string | null;
	address: string;
}

export const invoices = pgTable(
	'invoices',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		invoiceNumber: text('invoice_number').notNull().unique(),
		/** ZATCA Invoice Counter Value: strictly increasing, never reused. */
		invoiceCounterValue: bigint('invoice_counter_value', { mode: 'number' }).notNull().unique(),
		/** ZATCA UUID of the document. */
		zatcaUuid: uuid('zatca_uuid').notNull().defaultRandom().unique(),
		orderId: uuid('order_id')
			.notNull()
			.unique()
			.references(() => orders.id),
		companyId: uuid('company_id')
			.notNull()
			.references(() => companies.id),
		issuedAt: timestamp('issued_at', { withTimezone: true }).notNull().defaultNow(),
		dueDate: date('due_date', { mode: 'string' }).notNull(),
		subtotalHalalas: halalas('subtotal_halalas').notNull(),
		vatHalalas: halalas('vat_halalas').notNull(),
		totalHalalas: halalas('total_halalas').notNull(),
		amountPaidHalalas: halalas('amount_paid_halalas').notNull().default(0),
		status: invoiceStatusEnum('status').notNull().default('unpaid'),
		sellerSnapshot: jsonb('seller_snapshot').$type<PartySnapshot>().notNull(),
		buyerSnapshot: jsonb('buyer_snapshot').$type<PartySnapshot>().notNull(),
		/** Base64 TLV payload rendered as the invoice QR code. */
		zatcaQrPayload: text('zatca_qr_payload').notNull(),
		/** Hash chain (PIH): links every invoice to the one before it. */
		previousInvoiceHash: text('previous_invoice_hash').notNull(),
		invoiceHash: text('invoice_hash').notNull()
	},
	(table) => [
		index('invoices_company_idx').on(table.companyId, table.issuedAt),
		index('invoices_open_idx').on(table.companyId).where(sql`status in ('unpaid', 'partially_paid')`)
	]
);

// ─── Payments ───────────────────────────────────────────────────────────────

export const payments = pgTable(
	'payments',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		paymentNumber: text('payment_number').notNull().unique(),
		companyId: uuid('company_id')
			.notNull()
			.references(() => companies.id),
		method: paymentMethodEnum('method').notNull(),
		purpose: paymentPurposeEnum('purpose').notNull(),
		status: paymentStatusEnum('status').notNull(),
		amountHalalas: halalas('amount_halalas').notNull(),
		/** For `order_prepayment`: the order being paid before an invoice exists. */
		orderId: uuid('order_id').references(() => orders.id),
		gatewayInvoiceId: text('gateway_invoice_id').unique(),
		gatewayPaymentId: text('gateway_payment_id'),
		bankTransferReference: text('bank_transfer_reference'),
		receiptStorageKey: text('receipt_storage_key'),
		receiptOriginalFileName: text('receipt_original_file_name'),
		receiptMimeType: text('receipt_mime_type'),
		submittedByUserId: uuid('submitted_by_user_id')
			.notNull()
			.references(() => users.id),
		reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id),
		reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
		rejectionReason: text('rejection_reason'),
		completedAt: timestamp('completed_at', { withTimezone: true }),
		createdAt: createdAt()
	},
	(table) => [
		index('payments_company_idx').on(table.companyId, table.createdAt),
		index('payments_review_queue_idx').on(table.status)
	]
);

/** Which invoices a payment settles, and how much of each. */
export const paymentAllocations = pgTable(
	'payment_allocations',
	{
		paymentId: uuid('payment_id')
			.notNull()
			.references(() => payments.id, { onDelete: 'cascade' }),
		invoiceId: uuid('invoice_id')
			.notNull()
			.references(() => invoices.id),
		amountHalalas: halalas('amount_halalas').notNull()
	},
	(table) => [primaryKey({ columns: [table.paymentId, table.invoiceId] })]
);

// ─── Accounting ledger (source of the account statement) ───────────────────

export const ledgerEntries = pgTable(
	'ledger_entries',
	{
		id: bigserial('id', { mode: 'number' }).primaryKey(),
		companyId: uuid('company_id')
			.notNull()
			.references(() => companies.id),
		entryType: ledgerEntryTypeEnum('entry_type').notNull(),
		entryDate: timestamp('entry_date', { withTimezone: true }).notNull().defaultNow(),
		referenceNumber: text('reference_number').notNull(),
		descriptionAr: text('description_ar').notNull(),
		/** Increases what the company owes (invoices). */
		debitHalalas: halalas('debit_halalas').notNull().default(0),
		/** Decreases what the company owes (payments, credit notes). */
		creditHalalas: halalas('credit_halalas').notNull().default(0),
		invoiceId: uuid('invoice_id').references(() => invoices.id),
		paymentId: uuid('payment_id').references(() => payments.id),
		createdAt: createdAt()
	},
	(table) => [index('ledger_company_date_idx').on(table.companyId, table.entryDate, table.id)]
);

// ─── Audit log (append-only, enforced by a database trigger) ───────────────

export const auditLogs = pgTable(
	'audit_logs',
	{
		id: bigserial('id', { mode: 'number' }).primaryKey(),
		actorUserId: uuid('actor_user_id').references(() => users.id),
		actorRole: text('actor_role'),
		action: text('action').notNull(),
		entityType: text('entity_type').notNull(),
		entityId: text('entity_id'),
		companyId: uuid('company_id'),
		details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
		ipAddress: text('ip_address'),
		userAgent: text('user_agent'),
		createdAt: createdAt()
	},
	(table) => [
		index('audit_entity_idx').on(table.entityType, table.entityId),
		index('audit_created_idx').on(table.createdAt)
	]
);
