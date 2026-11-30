'use client';

import { useRouter } from 'next/navigation';
import { useState, type SyntheticEvent } from 'react';
import { Alert, Button, Field, Input } from '@/components/ui';
import { authErrorMessage } from '@/lib/auth-errors';
import { authClient } from '@/lib/auth-client';

export function SignUpForm() {
	const router = useRouter();
	const [error, setError] = useState<string>();
	const [pending, setPending] = useState(false);

	async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(undefined);
		setPending(true);
		const form = new FormData(event.currentTarget);
		const { error } = await authClient.signUp.email({
			name: String(form.get('name')),
			email: String(form.get('email')),
			password: String(form.get('password')),
		});
		setPending(false);
		if (error) return setError(authErrorMessage(error.code));
		router.push('/');
		router.refresh();
	}

	return (
		<form onSubmit={onSubmit} className="flex flex-col gap-4">
			{error && <Alert>{error}</Alert>}
			<Field label="Nama">
				<Input name="name" autoComplete="name" required />
			</Field>
			<Field label="Email">
				<Input name="email" type="email" autoComplete="email" required />
			</Field>
			<Field label="Password (minimal 8 karakter)">
				<Input name="password" type="password" autoComplete="new-password" minLength={8} required />
			</Field>
			<Button type="submit" disabled={pending}>
				{pending ? 'Memproses...' : 'Daftar'}
			</Button>
		</form>
	);
}
