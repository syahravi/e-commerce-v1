import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { db } from '@/db';
import * as schema from '@/db/schema';

export const ROLES = ['admin', 'buyer'] as const;
export type Role = (typeof ROLES)[number];

// Better Auth menolak request dari origin selain BETTER_AUTH_URL ("Invalid origin"). Di Vercel setiap
// deployment punya host sendiri (URL deployment, branch, dan domain produksi), jadi semuanya dipercaya.
const vercelOrigins = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
	.filter((host): host is string => Boolean(host))
	.map((host) => `https://${host}`);
export const auth = betterAuth({
	database: drizzleAdapter(db, { provider: 'sqlite', schema }),
	emailAndPassword: { enabled: true },
	user: {
		additionalFields: {
			// input: false → pendaftar tidak bisa menetapkan role sendiri; admin dibuat lewat seed.
			role: { type: 'string', required: true, defaultValue: 'buyer', input: false },
		},
	},
	trustedOrigins: vercelOrigins,
	plugins: [nextCookies()],
});
