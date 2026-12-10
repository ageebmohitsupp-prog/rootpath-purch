import { asc, desc, eq, sql } from 'drizzle-orm';
import { database } from '../db/client';
import { companies, users } from '../db/schema';
import { generateTemporaryPassword, hashPassword } from '../auth/password';
import { invalidateAllSessionsForUser } from '../auth/session';
import { recordAuditEvent, type AuditContext } from '../security/auditLog';
import { getCreditSummary, lockCompanyForCreditChange } from './creditService';
import type { UserRole } from '../../shared/roles';

export async function listCompaniesWithBalances() {
	return database
		.select({
			id: companies.id,
			legalName: companies.legalName,
			commercialRegistrationNumber: companies.commercialRegistrationNumber,
			city: companies.city,
			status: companies.status,
			creditLimitHalalas: companies.creditLimitHalalas,
			outstandingHalalas: sql<string>`coalesce((
				select sum(i.total_halalas - i.amount_paid_halalas) from invoices i
				where i.company_id = ${companies.id} and i.status in ('unpaid', 'partially_paid')
			), 0)`,
			userCount: sql<number>`(select count(*)::int from users u where u.company_id = ${companies.id})`
		})
		.from(companies)
		.orderBy(asc(companies.legalName));
}

export async function getCompanyForAdmin(companyId: string) {
	const [company] = await database.select().from(companies).where(eq(companies.id, companyId));
	if (!company) return null;
	const companyUsers = await database
		.select({ id: users.id, fullName: users.fullName, email: users.email, phone: users.phone, role: users.role, isActive: users.isActive, lastLoginAt: users.lastLoginAt })
		.from(users)
		.where(eq(users.companyId, companyId))
		.orderBy(desc(users.createdAt));
	const credit = await getCreditSummary(companyId);
	return { company, companyUsers, credit };
}

export interface CompanyTermsUpdate {
	legalName: string;
	vatNumber: string | null;
	city: string;
	addressLine: string;
	creditLimitHalalas: number;
	paymentTermDays: number;
	approvalThresholdHalalas: number | null;
	status: 'active' | 'suspended';
}

export async function updateCompanyTerms(companyId: string, update: CompanyTermsUpdate, auditContext: AuditContext): Promise<boolean> {
	return database.transaction(async (transaction) => {
		const before = await lockCompanyForCreditChange(transaction, companyId).catch(() => null);
		if (!before) return false;

		await transaction.update(companies).set(update).where(eq(companies.id, companyId));

		if (before.creditLimitHalalas !== update.creditLimitHalalas) {
			await recordAuditEvent(
				auditContext,
				{
					action: 'company.credit_limit_changed',
					entityType: 'company',
					entityId: companyId,
					companyId,
					details: { fromHalalas: before.creditLimitHalalas, toHalalas: update.creditLimitHalalas }
				},
				transaction
			);
		}
		if (before.status !== update.status) {
			await recordAuditEvent(
				auditContext,
				{ action: 'company.status_changed', entityType: 'company', entityId: companyId, companyId, details: { from: before.status, to: update.status } },
				transaction
			);
			if (update.status === 'suspended') {
				await transaction.execute(sql`delete from sessions where user_id in (select id from users where company_id = ${companyId})`);
			}
		}
		await recordAuditEvent(
			auditContext,
			{
				action: 'company.updated',
				entityType: 'company',
				entityId: companyId,
				companyId,
				details: {
					paymentTermDays: { from: before.paymentTermDays, to: update.paymentTermDays },
					approvalThresholdHalalas: { from: before.approvalThresholdHalalas, to: update.approvalThresholdHalalas }
				}
			},
			transaction
		);
		return true;
	});
}

export type CreateUserResult = { ok: true; temporaryPassword: string } | { ok: false; reason: 'duplicate_email' };

export async function createUser(
	input: { companyId: string | null; fullName: string; email: string; phone: string | null; role: UserRole },
	auditContext: AuditContext
): Promise<CreateUserResult> {
	const [existingUser] = await database.select({ id: users.id }).from(users).where(eq(users.email, input.email));
	if (existingUser) return { ok: false, reason: 'duplicate_email' };

	const temporaryPassword = generateTemporaryPassword();
	const [createdUser] = await database
		.insert(users)
		.values({ ...input, passwordHash: await hashPassword(temporaryPassword) })
		.returning({ id: users.id });
	await recordAuditEvent(auditContext, {
		action: 'user.created',
		entityType: 'user',
		entityId: createdUser.id,
		companyId: input.companyId,
		details: { role: input.role, email: input.email }
	});
	return { ok: true, temporaryPassword };
}

export async function resetUserPassword(userId: string, auditContext: AuditContext): Promise<string | null> {
	const temporaryPassword = generateTemporaryPassword();
	const updatedRows = await database
		.update(users)
		.set({ passwordHash: await hashPassword(temporaryPassword), passwordChangedAt: new Date(), failedLoginAttempts: 0, lockedUntil: null })
		.where(eq(users.id, userId))
		.returning({ companyId: users.companyId });
	if (updatedRows.length === 0) return null;
	await invalidateAllSessionsForUser(userId);
	await recordAuditEvent(auditContext, { action: 'user.password_reset', entityType: 'user', entityId: userId, companyId: updatedRows[0].companyId });
	return temporaryPassword;
}

export async function setUserActive(userId: string, isActive: boolean, auditContext: AuditContext): Promise<void> {
	const updatedRows = await database.update(users).set({ isActive }).where(eq(users.id, userId)).returning({ companyId: users.companyId });
	if (!isActive) await invalidateAllSessionsForUser(userId);
	await recordAuditEvent(auditContext, {
		action: 'user.deactivated',
		entityType: 'user',
		entityId: userId,
		companyId: updatedRows[0]?.companyId ?? null,
		details: { isActive }
	});
}
