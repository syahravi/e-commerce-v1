import { createAuthClient } from 'better-auth/react';
import { inferAdditionalFields } from 'better-auth/client/plugins';
import type { auth } from '@/lib/auth';

// inferAdditionalFields membuat `user.role` bertipe di sisi client.
export const authClient = createAuthClient({ plugins: [inferAdditionalFields<typeof auth>()] });
