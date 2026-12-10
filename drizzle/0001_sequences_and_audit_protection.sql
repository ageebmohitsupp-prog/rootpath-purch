-- Document number sequences (never reused, safe under concurrency).
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1001;
--> statement-breakpoint
CREATE SEQUENCE IF NOT EXISTS invoice_counter_seq START 1;
--> statement-breakpoint
CREATE SEQUENCE IF NOT EXISTS payment_number_seq START 1;
--> statement-breakpoint

-- Audit log and ledger are append-only: block UPDATE, DELETE and TRUNCATE at the database level.
CREATE OR REPLACE FUNCTION prevent_immutable_row_modification() RETURNS trigger AS $$
BEGIN
	RAISE EXCEPTION '% is append-only: rows cannot be changed or deleted', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_update_or_delete
	BEFORE UPDATE OR DELETE ON audit_logs
	FOR EACH ROW EXECUTE FUNCTION prevent_immutable_row_modification();
--> statement-breakpoint
CREATE TRIGGER audit_logs_no_truncate
	BEFORE TRUNCATE ON audit_logs
	FOR EACH STATEMENT EXECUTE FUNCTION prevent_immutable_row_modification();
--> statement-breakpoint

-- Ledger entries are immutable too: corrections are new entries (credit notes / adjustments).
CREATE TRIGGER ledger_entries_no_update_or_delete
	BEFORE UPDATE OR DELETE ON ledger_entries
	FOR EACH ROW EXECUTE FUNCTION prevent_immutable_row_modification();
--> statement-breakpoint

-- Financial sanity checks.
ALTER TABLE companies ADD CONSTRAINT companies_credit_limit_non_negative CHECK (credit_limit_halalas >= 0);
--> statement-breakpoint
ALTER TABLE companies ADD CONSTRAINT companies_payment_terms_range CHECK (payment_term_days BETWEEN 0 AND 180);
--> statement-breakpoint
ALTER TABLE products ADD CONSTRAINT products_price_positive CHECK (unit_price_halalas > 0);
--> statement-breakpoint
ALTER TABLE cart_items ADD CONSTRAINT cart_items_quantity_range CHECK (quantity BETWEEN 1 AND 10000);
--> statement-breakpoint
ALTER TABLE order_items ADD CONSTRAINT order_items_quantity_positive CHECK (quantity > 0);
--> statement-breakpoint
ALTER TABLE invoices ADD CONSTRAINT invoices_paid_within_total CHECK (amount_paid_halalas BETWEEN 0 AND total_halalas);
--> statement-breakpoint
ALTER TABLE payments ADD CONSTRAINT payments_amount_positive CHECK (amount_halalas > 0);
--> statement-breakpoint
ALTER TABLE ledger_entries ADD CONSTRAINT ledger_one_sided_amount CHECK (
	debit_halalas >= 0 AND credit_halalas >= 0 AND (debit_halalas = 0 OR credit_halalas = 0)
);
