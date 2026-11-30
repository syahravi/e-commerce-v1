import { defineConfig } from 'drizzle-kit';

const url = process.env.TURSO_DATABASE_URL ?? 'file:local.db';
const authToken = process.env.TURSO_AUTH_TOKEN;

// Turso Cloud butuh token; file SQLite lokal tidak, dan dialect `turso` menolak token kosong.
export default defineConfig(
	authToken
		? { dialect: 'turso', schema: './src/db/schema.ts', out: './drizzle', dbCredentials: { url, authToken } }
		: { dialect: 'sqlite', schema: './src/db/schema.ts', out: './drizzle', dbCredentials: { url } },
);
