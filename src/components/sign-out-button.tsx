'use client';

import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export function SignOutButton() {
	const router = useRouter();

	async function signOut() {
		await authClient.signOut({
			fetchOptions: {
				onSuccess: () => {
					router.push('/masuk');
					router.refresh();
				},
			},
		});
	}

	return (
		<button type="button" onClick={signOut} className="text-sm text-zinc-600 hover:text-zinc-900">
			Keluar
		</button>
	);
}
