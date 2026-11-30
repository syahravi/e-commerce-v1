'use client';

import { useActionState } from 'react';
import { checkoutAction } from '@/app/actions/orders';
import { Alert, Button } from '@/components/ui';
import type { FormState } from '@/lib/action';

export function CheckoutButton() {
	const [state, formAction, isPending] = useActionState<FormState>(checkoutAction, {});

	return (
		<form action={formAction} className="flex flex-col items-end gap-3">
			{state.error ? <Alert>{state.error}</Alert> : null}
			<Button type="submit" disabled={isPending}>
				{isPending ? 'Memproses...' : 'Checkout'}
			</Button>
		</form>
	);
}
