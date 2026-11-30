'use client';

import { useState, useTransition } from 'react';
import { cancelOrderAction, payOrderAction } from '@/app/actions/orders';
import { Alert, Button } from '@/components/ui';
import type { FormState } from '@/lib/action';

export function OrderActions({ orderId }: { orderId: string }) {
	const [error, setError] = useState<string>();
	const [isPending, startTransition] = useTransition();

	function run(action: (orderId: string) => Promise<FormState>) {
		setError(undefined);
		startTransition(async () => {
			const result = await action(orderId);
			setError(result.error);
		});
	}

	return (
		<div className="flex flex-col gap-3">
			{error ? <Alert>{error}</Alert> : null}
			<div className="flex flex-wrap gap-3">
				<Button type="button" disabled={isPending} onClick={() => run(payOrderAction)}>
					Simulasi Bayar Berhasil
				</Button>
				<Button type="button" variant="secondary" disabled={isPending} onClick={() => run(cancelOrderAction)}>
					Simulasi Batalkan Pesanan
				</Button>
			</div>
		</div>
	);
}
