/** Applies pending SQL migrations. Run on every deploy before starting the app: `npm run db:migrate`. */
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

const migrationConnection = postgres(databaseUrl, { max: 1 });
await migrate(drizzle(migrationConnection), { migrationsFolder: './drizzle' });
await migrationConnection.end();
console.log('✓ Database migrations applied');
