import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Unit tests run on plain TypeScript modules, without the SvelteKit plugin.
 * They exercise pure business rules only, so no database is needed: the
 * connection pool is lazy and never opens with this placeholder URL.
 */
export default defineConfig({
	resolve: {
		alias: { '$app/env': fileURLToPath(new URL('./tests/stubs/appEnv.ts', import.meta.url)) }
	},
	test: {
		include: ['tests/**/*.test.ts'],
		environment: 'node',
		env: {
			NODE_ENV: 'test',
			DATABASE_URL: 'postgres://unit-tests-do-not-connect@127.0.0.1:1/none'
		}
	}
});
