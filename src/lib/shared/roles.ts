/**
 * Role-based access control (RBAC).
 *
 * Company roles belong to a customer company; platform roles are Rootpath staff.
 * Permissions are checked on the SERVER for every action (see `guards.ts`);
 * the UI only uses them to hide buttons a user cannot use.
 */

export const USER_ROLES = [
	'company_buyer',
	'company_finance',
	'company_admin',
	'platform_finance',
	'platform_admin'
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const COMPANY_ROLES: readonly UserRole[] = ['company_buyer', 'company_finance', 'company_admin'];
export const PLATFORM_ROLES: readonly UserRole[] = ['platform_finance', 'platform_admin'];

export const ROLE_LABELS_AR: Record<UserRole, string> = {
	company_buyer: 'مسؤول مشتريات',
	company_finance: 'مدير مالي',
	company_admin: 'مدير حساب الشركة',
	platform_finance: 'محاسب Rootpath',
	platform_admin: 'مدير المنصة'
};

export type Permission =
	| 'catalog:browse'
	| 'orders:place'
	| 'orders:approve'
	| 'invoices:view'
	| 'invoices:pay'
	| 'statement:view'
	| 'admin:access'
	| 'admin:review_payments'
	| 'admin:manage_companies'
	| 'admin:manage_credit_limits'
	| 'admin:manage_products'
	| 'admin:manage_orders'
	| 'admin:view_audit_log';

const PERMISSIONS_BY_ROLE: Record<UserRole, readonly Permission[]> = {
	company_buyer: ['catalog:browse', 'orders:place', 'invoices:view', 'statement:view'],
	company_finance: ['catalog:browse', 'orders:place', 'orders:approve', 'invoices:view', 'invoices:pay', 'statement:view'],
	company_admin: ['catalog:browse', 'orders:place', 'orders:approve', 'invoices:view', 'invoices:pay', 'statement:view'],
	platform_finance: ['admin:access', 'admin:review_payments', 'admin:manage_orders', 'admin:view_audit_log'],
	platform_admin: [
		'admin:access',
		'admin:review_payments',
		'admin:manage_companies',
		'admin:manage_credit_limits',
		'admin:manage_products',
		'admin:manage_orders',
		'admin:view_audit_log'
	]
};

export function roleHasPermission(role: UserRole, permission: Permission): boolean {
	return PERMISSIONS_BY_ROLE[role].includes(permission);
}

export function isCompanyRole(role: UserRole): boolean {
	return COMPANY_ROLES.includes(role);
}

export function isPlatformRole(role: UserRole): boolean {
	return PLATFORM_ROLES.includes(role);
}
