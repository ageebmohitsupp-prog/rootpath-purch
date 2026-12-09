import { requirePlatformStaff } from '#lib/server/auth/guards.ts';
import { listAuditLog } from '#lib/server/services/adminOverviewService.ts';
import { uuidField } from '#lib/server/validation.ts';
import type { PageServerLoad } from './$types';

const ENTITY_TYPES = ['payment', 'invoice', 'order', 'company', 'user', 'product', 'account_request'];

export const load: PageServerLoad = async (event) => {
	requirePlatformStaff(event, 'admin:view_audit_log');
	const entityType = event.url.searchParams.get('type') ?? '';
	const companyId = uuidField.safeParse(event.url.searchParams.get('company'));
	const entries = await listAuditLog({
		entityType: ENTITY_TYPES.includes(entityType) ? entityType : undefined,
		companyId: companyId.success ? companyId.data : undefined
	});
	return { entries, entityType, entityTypes: ENTITY_TYPES };
};
