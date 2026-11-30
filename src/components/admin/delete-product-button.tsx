'use client';

import { useState, useTransition } from 'react';
import { Alert, Button } from '@/components/ui';
import type { FormState } from '@/lib/action';

export function DeleteProductButton({
	productName,
	action,
}: {
	productName: string;
	action: () => Promise<FormState>;
}) {
	const [pending, startTransition] = useTransition();
	const [error, setError] = useState<string>();

	function handleClick() {
		if (!window.confirm(`Hapus produk "${productName}"?`)) return;
		setError(undefined);
		startTransition(async () => {
			const result = await action();
			if (result.error) setError(result.error);
		});
	}

	return (
		<div className="flex flex-col items-end gap-2">
			<Button type="button" variant="danger" className="px-3 py-1" disabled={pending} onClick={handleClick}>
				{pending ? 'Menghapus...' : 'Hapus'}
			</Button>
			{error ? <Alert>{error}</Alert> : null}
		</div>
	);
}
