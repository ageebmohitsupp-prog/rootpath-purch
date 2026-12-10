/**
 * Audit trail for every security-relevant and financial operation.
 * The `audit_logs` table is append-only: a database trigger rejects any
 * UPDATE or DELETE, so entries cannot be silently altered.
 */
import { database, type DatabaseExecutor } from '../db/client';
import { auditLogs } from '../db/schema';
import type { AuthenticatedUser } from '../auth/session';

export type AuditAction =
	| 'auth.login_succeeded'
	| 'auth.login_failed'
	| 'auth.account_locked'
	| 'auth.logout'
	| 'auth.password_changed'
	| 'account_request.submitted'
	| 'account_request.approved'
	| 'account_request.rejected'
	| 'company.created'
	| 'company.updated'
	| 'company.credit_limit_changed'
	| 'company.status_changed'
	| 'user.created'
	| 'user.deactivated'
	| 'user.password_reset'
	| 'product.created'
	| 'product.updated'
	| 'order.placed'
	| 'order.approved'
	| 'order.rejected'
	| 'order.cancelled'
	| 'order.status_changed'
	| 'invoice.issued'
	| 'payment.online_started'
	| 'payment.online_completed'
	| 'payment.online_failed'
	| 'payment.bank_transfer_submitted'
	| 'payment.bank_transfer_approved'
	| 'payment.bank_transfer_rejected'
	| 'payment.receipt_downloaded';

export interface AuditContext {
	actor: Pick<AuthenticatedUser, 'id' | 'role'> | null;
	ipAddress: string | null;
	userAgent: string | null;
}

export interface AuditEntry {
	action: AuditAction;
	entityType: string;
	entityId?: string | null;
	companyId?: string | null;
	details?: Record<string, unknown>;
}

/** Pass the open transaction so the audit row commits or rolls back with the change it records. */
export async function recordAuditEvent(
	context: AuditContext,
	entry: AuditEntry,
	executor: DatabaseExecutor = database
): Promise<void> {
	await executor.insert(auditLogs).values({
		actorUserId: context.actor?.id ?? null,
		actorRole: context.actor?.role ?? null,
		action: entry.action,
		entityType: entry.entityType,
		entityId: entry.entityId ?? null,
		companyId: entry.companyId ?? null,
		details: entry.details ?? {},
		ipAddress: context.ipAddress,
		userAgent: context.userAgent?.slice(0, 300) ?? null
	});
}
