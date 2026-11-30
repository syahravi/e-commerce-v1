'use client';

import { useState, useTransition } from 'react';
import { removeCartItemAction, setCartItemQtyAction } from '@/app/actions/cart';
import { Alert, Button, Input } from '@/components/ui';
import type { FormState } from '@/lib/action';

export function CartLineControls({ itemId, qty, label }: { itemId: string; qty: number; label: string }) {
	const [value, setValue] = useState(String(qty));
	const [error, setError] = useState<string>();
	const [isPending, startTransition] = useTransition();

	function run(action: () => Promise<FormState>) {
		startTransition(async () => {
			const result = await action();
			setError(result.error);
		});
	}

	return (
		<div className="flex flex-col gap-2">
			<form
				className="flex flex-wrap items-center gap-2"
				onSubmit={(event) => {
					event.preventDefault();
					run(() => setCartItemQtyAction(itemId, Number(value)));
				}}
			>
				<Input
					type="number"
					min={1}
					max={99}
					value={value}
					onChange={(event) => setValue(event.target.value)}
					aria-label={`Jumlah ${label}`}
					className="w-20"
					required
				/>
				<Button type="submit" variant="secondary" disabled={isPending}>
					Ubah
				</Button>
				<Button
					type="button"
					variant="danger"
					disabled={isPending}
					onClick={() => run(() => removeCartItemAction(itemId))}
				>
					Hapus
				</Button>
			</form>
			{error ? <Alert>{error}</Alert> : null}
		</div>
	);
}
