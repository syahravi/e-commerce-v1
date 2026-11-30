'use client';

import { useRouter } from 'next/navigation';
import { useState, type SyntheticEvent } from 'react';
import { Alert, Button, Field, Input } from '@/components/ui';
import { authErrorMessage } from '@/lib/auth-errors';
import { authClient } from '@/lib/auth-client';

export function SignInForm() {
	const router = useRouter();
	const [error, setError] = useState<string>();
	const [pending, setPending] = useState(false);

	async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(undefined);
		setPending(true);
		const form = new FormData(event.currentTarget);
		const { data, error } = await authClient.signIn.email({
			email: String(form.get('email')),
			password: String(form.get('password')),
		});
		setPending(false);
		if (error || !data) return setError(authErrorMessage(error?.code));
		router.push(data.user.role === 'admin' ? '/admin' : '/');
		router.refresh();
	}

	return (
		<form onSubmit={onSubmit} className="flex flex-col gap-4">
			{error && <Alert>{error}</Alert>}
			<Field label="Email">
				<Input name="email" type="email" autoComplete="email" required />
			</Field>
			<Field label="Password">
				<Input name="password" type="password" autoComplete="current-password" required />
			</Field>
			<Button type="submit" disabled={pending}>
				{pending ? 'Memproses...' : 'Masuk'}
			</Button>
		</form>
	);
}
