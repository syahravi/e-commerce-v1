import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { db } from '@/db';
import * as schema from '@/db/schema';

export const ROLES = ['admin', 'buyer'] as const;
export type Role = (typeof ROLES)[number];

export const auth = betterAuth({
	database: drizzleAdapter(db, { provider: 'sqlite', schema }),
	emailAndPassword: { enabled: true },
	user: {
		additionalFields: {
			// input: false → pendaftar tidak bisa menetapkan role sendiri; admin dibuat lewat seed.
			role: { type: 'string', required: true, defaultValue: 'buyer', input: false },
		},
	},
	plugins: [nextCookies()],
});
