import { and, desc, eq } from 'drizzle-orm';
import { database } from '../db/client';
import { accountRequests, companies, users } from '../db/schema';
import { generateTemporaryPassword, hashPassword } from '../auth/password';
import { recordAuditEvent, type AuditContext } from '../security/auditLog';
import type { AuthenticatedUser } from '../auth/session';

export type ExpectedMonthlyVolume = (typeof accountRequests.$inferSelect)['expectedMonthlyVolume'];

export const EXPECTED_VOLUME_LABELS_AR: Record<ExpectedMonthlyVolume, string> = {
	under_20k: 'أقل من 20 ألف ر.س',
	'20k_50k': '20 – 50 ألف ر.س',
	'50k_150k': '50 – 150 ألف ر.س',
	over_150k: 'أكثر من 150 ألف ر.س'
};

export interface NewAccountRequest {
	companyName: string;
	commercialRegistrationNumber: string;
	contactName: string;
	phone: string;
	email: string;
	expectedMonthlyVolume: ExpectedMonthlyVolume;
}

export async function submitAccountRequest(request: NewAccountRequest, auditContext: AuditContext): Promise<void> {
	// Silently ignore duplicates of a still-pending request (no information leak, no spam).
	const [duplicatePendingRequest] = await database
		.select({ id: accountRequests.id })
		.from(accountRequests)
		.where(
			and(eq(accountRequests.commercialRegistrationNumber, request.commercialRegistrationNumber), eq(accountRequests.status, 'pending'))
		);
	if (duplicatePendingRequest) return;

	const [createdRequest] = await database
		.insert(accountRequests)
		.values({ ...request, ipAddress: auditContext.ipAddress })
		.returning({ id: accountRequests.id });
	await recordAuditEvent(auditContext, {
		action: 'account_request.submitted',
		entityType: 'account_request',
		entityId: createdRequest.id,
		details: { companyName: request.companyName }
	});
}

export async function listAccountRequests(status: 'pending' | 'approved' | 'rejected' = 'pending') {
	return database.select().from(accountRequests).where(eq(accountRequests.status, status)).orderBy(desc(accountRequests.createdAt)).limit(200);
}

export interface ApproveAccountRequestInput {
	requestId: string;
	legalName: string;
	vatNumber: string | null;
	city: string;
	addressLine: string;
	creditLimitHalalas: number;
	paymentTermDays: number;
	approvalThresholdHalalas: number | null;
}

export type ApproveAccountRequestResult =
	| { ok: true; companyId: string; adminEmail: string; temporaryPassword: string }
	| { ok: false; reason: 'not_found' | 'already_reviewed' | 'duplicate_company' | 'duplicate_email' };

/** Creates the company and its first admin user. The temporary password is shown ONCE to staff. */
export async function approveAccountRequest(
	staffUser: AuthenticatedUser,
	input: ApproveAccountRequestInput,
	auditContext: AuditContext
): Promise<ApproveAccountRequestResult> {
	const temporaryPassword = generateTemporaryPassword();
	const passwordHash = await hashPassword(temporaryPassword);

	return database.transaction(async (transaction) => {
		const [request] = await transaction.select().from(accountRequests).where(eq(accountRequests.id, input.requestId)).for('update');
		if (!request) return { ok: false, reason: 'not_found' };
		if (request.status !== 'pending') return { ok: false, reason: 'already_reviewed' };

		const [existingCompany] = await transaction
			.select({ id: companies.id })
			.from(companies)
			.where(eq(companies.commercialRegistrationNumber, request.commercialRegistrationNumber));
		if (existingCompany) return { ok: false, reason: 'duplicate_company' };

		const [existingUser] = await transaction.select({ id: users.id }).from(users).where(eq(users.email, request.email));
		if (existingUser) return { ok: false, reason: 'duplicate_email' };

		const [createdCompany] = await transaction
			.insert(companies)
			.values({
				legalName: input.legalName,
				commercialRegistrationNumber: request.commercialRegistrationNumber,
				vatNumber: input.vatNumber,
				city: input.city,
				addressLine: input.addressLine,
				creditLimitHalalas: input.creditLimitHalalas,
				paymentTermDays: input.paymentTermDays,
				approvalThresholdHalalas: input.approvalThresholdHalalas
			})
			.returning({ id: companies.id });

		const [createdUser] = await transaction
			.insert(users)
			.values({
				companyId: createdCompany.id,
				fullName: request.contactName,
				email: request.email,
				phone: request.phone,
				passwordHash,
				role: 'company_admin'
			})
			.returning({ id: users.id });

		await transaction
			.update(accountRequests)
			.set({ status: 'approved', reviewedByUserId: staffUser.id, reviewedAt: new Date(), createdCompanyId: createdCompany.id })
			.where(eq(accountRequests.id, request.id));

		for (const entry of [
			{ action: 'account_request.approved' as const, entityType: 'account_request', entityId: request.id },
			{ action: 'company.created' as const, entityType: 'company', entityId: createdCompany.id, details: { creditLimitHalalas: input.creditLimitHalalas } },
			{ action: 'user.created' as const, entityType: 'user', entityId: createdUser.id, details: { role: 'company_admin' } }
		]) {
			await recordAuditEvent(auditContext, { ...entry, companyId: createdCompany.id }, transaction);
		}

		return { ok: true, companyId: createdCompany.id, adminEmail: request.email, temporaryPassword };
	});
}

export async function rejectAccountRequest(staffUser: AuthenticatedUser, requestId: string, auditContext: AuditContext): Promise<boolean> {
	const updatedRows = await database
		.update(accountRequests)
		.set({ status: 'rejected', reviewedByUserId: staffUser.id, reviewedAt: new Date() })
		.where(and(eq(accountRequests.id, requestId), eq(accountRequests.status, 'pending')))
		.returning({ id: accountRequests.id });
	if (updatedRows.length === 0) return false;
	await recordAuditEvent(auditContext, { action: 'account_request.rejected', entityType: 'account_request', entityId: requestId });
	return true;
}
