'use client';

import Link from 'next/link';
import { startTransition, useActionState, useState, type SyntheticEvent } from 'react';
import { addToCartAction, type CartActionState } from '@/app/actions/cart';
import { Alert, Button, Input } from '@/components/ui';
import { formatRupiah } from '@/lib/format';

type VariantOption = { id: string; name: string; price: number; stock: number };

type AddToCartInput = { variantId: string; qty: number };

export function AddToCartForm({ variants }: { variants: VariantOption[] }) {
	const [variantId, setVariantId] = useState(variants.find((variant) => variant.stock > 0)?.id ?? '');
	const [qty, setQty] = useState('1');
	const [state, dispatch, isPending] = useActionState<CartActionState, AddToCartInput>(
		(_previous, input) => addToCartAction(input.variantId, input.qty),
		{},
	);
	const soldOut = variants.every((variant) => variant.stock === 0);

	// Tanpa atribut `action` pada <form>: React 19 mereset field form setelah action selesai,
	// sehingga pilihan varian dan jumlah hilang saat pesan galat tampil. Nilai di sini dipegang state.
	function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
		event.preventDefault();
		startTransition(() => dispatch({ variantId, qty: Number(qty) }));
	}

	return (
		<form onSubmit={onSubmit} className="flex flex-col gap-4">
			<fieldset className="flex flex-col gap-2">
				<legend className="mb-1 text-sm font-medium text-zinc-800">Pilih varian</legend>
				{variants.map((variant) => {
					const empty = variant.stock === 0;
					return (
						<label
							key={variant.id}
							className={`flex items-center gap-3 rounded-md border px-3 py-2 text-sm ${
								empty ? 'border-zinc-200 text-zinc-400' : 'border-zinc-300'
							}`}
						>
							<input
								type="radio"
								name="variantId"
								value={variant.id}
								checked={variantId === variant.id}
								disabled={empty}
								onChange={() => setVariantId(variant.id)}
							/>
							<span className="flex-1 font-medium">{variant.name}</span>
							<span>{formatRupiah(variant.price)}</span>
							<span className="w-24 text-right">{empty ? 'Stok habis' : `Stok: ${variant.stock}`}</span>
						</label>
					);
				})}
			</fieldset>
			<label className="flex w-32 flex-col gap-1 text-sm font-medium text-zinc-800">
				Jumlah
				<Input
					type="number"
					name="qty"
					min={1}
					max={99}
					value={qty}
					onChange={(event) => setQty(event.target.value)}
					required
					disabled={soldOut}
				/>
			</label>
			{state.error ? <Alert>{state.error}</Alert> : null}
			{state.ok ? (
				<div className="flex flex-col gap-2">
					<Alert tone="success">{state.ok}</Alert>
					<Link href="/keranjang" className="text-sm font-medium underline">
						Lihat Keranjang
					</Link>
				</div>
			) : null}
			<div>
				<Button type="submit" disabled={isPending || soldOut || variantId === ''}>
					{isPending ? 'Menambahkan...' : 'Tambah ke Keranjang'}
				</Button>
			</div>
		</form>
	);
}
