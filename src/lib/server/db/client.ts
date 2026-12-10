import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { appConfig } from '../config';
import * as schema from './schema';

/**
 * One shared connection pool per process.
 * `postgres` uses parameterised queries for every value, which (together with
 * Drizzle's query builder) protects against SQL injection.
 */
export const databaseConnection = postgres(appConfig.DATABASE_URL, {
	max: appConfig.DATABASE_POOL_SIZE,
	idle_timeout: 30,
	connect_timeout: 10,
	prepare: true,
	connection: { application_name: 'rootpath-web', statement_timeout: 15_000 }
});

export const database = drizzle(databaseConnection, { schema });

export type Database = typeof database;
export type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];
/** Either the pool or an open transaction: lets services join a caller's transaction. */
export type DatabaseExecutor = Database | DatabaseTransaction;
