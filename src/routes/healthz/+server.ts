/** Health check for the load balancer / uptime monitor: verifies the database answers. */
import { sql } from 'drizzle-orm';
import { database } from '#lib/server/db/client.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	try {
		await database.execute(sql`select 1`);
		return new Response('ok', { headers: { 'Cache-Control': 'no-store' } });
	} catch {
		return new Response('database unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } });
	}
};
