import type { AuthenticatedUser } from '#lib/server/auth/session.ts';
import type { AuditContext } from '#lib/server/security/auditLog.ts';

declare global {
	namespace App {
		interface Error {
			message: string;
			referenceId?: string;
		}
		interface Locals {
			currentUser: AuthenticatedUser | null;
			sessionToken: string | null;
			clientIpAddress: string | null;
			auditContext: AuditContext;
		}
	}
}

export {};
