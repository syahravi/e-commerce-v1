'use client';

import { useActionState, useState } from 'react';
import { Alert, Button, ButtonLink, Field, Input, Textarea } from '@/components/ui';
import type { FormState } from '@/lib/action';

export interface VariantDraft {
	id?: string;
	name: string;
	price: string;
	stock: string;
}

export interface ProductDraft {
	name: string;
	description: string;
	variants: VariantDraft[];
}

type Row = VariantDraft & { key: string };

const EMPTY_VARIANT: VariantDraft = { name: '', price: '', stock: '' };

/** Kunci lokal per baris agar state input tidak tertukar saat baris dihapus. */
const newRow = (variant: VariantDraft): Row => ({ ...variant, key: crypto.randomUUID() });

/** Kolom kosong dikirim sebagai NaN (menjadi null di JSON) agar service membalas "harus berupa angka". */
function toNumber(value: string) {
	return value.trim() === '' ? Number.NaN : Number(value);
}

export function ProductForm({
	action,
	initial,
	submitLabel,
}: {
	action: (prevState: FormState, formData: FormData) => Promise<FormState>;
	initial?: ProductDraft;
	submitLabel: string;
}) {
	const [state, formAction, pending] = useActionState(action, {});

	const [name, setName] = useState(initial?.name ?? '');
	const [description, setDescription] = useState(initial?.description ?? '');
	const [rows, setRows] = useState<Row[]>(() =>
		(initial?.variants.length ? initial.variants : [EMPTY_VARIANT]).map(newRow),
	);

	function updateRow(key: string, patch: Partial<VariantDraft>) {
		setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
	}

	const payload = JSON.stringify({
		name,
		description,
		variants: rows.map((row) => ({
			...(row.id ? { id: row.id } : {}),
			name: row.name,
			price: toNumber(row.price),
			stock: toNumber(row.stock),
		})),
	});

	return (
		<form action={formAction} className="flex flex-col gap-6">
			<input type="hidden" name="payload" value={payload} />

			{state.error ? <Alert>{state.error}</Alert> : null}

			<Field label="Nama">
				<Input type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required />
			</Field>

			<Field label="Deskripsi">
				<Textarea
					value={description}
					onChange={(event) => setDescription(event.target.value)}
					rows={4}
					maxLength={1000}
				/>
			</Field>

			<fieldset className="flex flex-col gap-3">
				<legend className="mb-1 text-sm font-medium text-zinc-800">Varian</legend>
				<p className="text-sm text-zinc-600">Harga dan stok diatur per varian. Minimal ada satu varian.</p>

				{rows.map((row, index) => (
					<div
						key={row.key}
						className="grid gap-3 rounded-md border border-zinc-200 p-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
					>
						<Field label={`Nama varian ${index + 1}`}>
							<Input
								type="text"
								value={row.name}
								onChange={(event) => updateRow(row.key, { name: event.target.value })}
								maxLength={50}
								required
							/>
						</Field>
						<Field label={`Harga (Rp) varian ${index + 1}`}>
							<Input
								type="number"
								inputMode="numeric"
								min={1}
								step={1}
								value={row.price}
								onChange={(event) => updateRow(row.key, { price: event.target.value })}
								required
							/>
						</Field>
						<Field label={`Stok varian ${index + 1}`}>
							<Input
								type="number"
								inputMode="numeric"
								min={0}
								step={1}
								value={row.stock}
								onChange={(event) => updateRow(row.key, { stock: event.target.value })}
								required
							/>
						</Field>
						<Button
							type="button"
							variant="secondary"
							disabled={rows.length === 1}
							onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}
						>
							Hapus
						</Button>
					</div>
				))}

				<div>
					<Button
						type="button"
						variant="secondary"
						onClick={() => setRows((current) => [...current, newRow(EMPTY_VARIANT)])}
					>
						Tambah Varian
					</Button>
				</div>
			</fieldset>

			<div className="flex gap-3">
				<Button type="submit" disabled={pending}>
					{pending ? 'Menyimpan...' : submitLabel}
				</Button>
				<ButtonLink href="/admin" variant="secondary">
					Batal
				</ButtonLink>
			</div>
		</form>
	);
}
