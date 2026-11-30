import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth, type Role } from '@/lib/auth';

// cache() membuat sesi dibaca sekali per request.
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export async function requireUser() {
	const session = await getSession();
	if (!session) redirect('/masuk');
	return session.user;
}

/** Halaman/aksi khusus satu peran. Peran lain dialihkan ke beranda (halaman) atau ditolak (aksi). */
export async function requireRole(role: Role) {
	const user = await requireUser();
	if (user.role !== role) redirect('/');
	return user;
}
