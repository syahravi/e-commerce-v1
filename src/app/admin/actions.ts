'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { toFormState, type FormState } from '@/lib/action';
import { requireRole } from '@/lib/session';
import { createProduct, deleteProduct, updateProduct } from '@/server/products';

const INVALID_FORM: FormState = { error: 'Data formulir tidak valid.' };

/** Halaman yang datanya berubah saat produk dibuat, diubah, atau dihapus. */
function revalidateProductPages() {
	revalidatePath('/admin');
	revalidatePath('/');
	revalidatePath('/', 'layout');
}

/** Formulir mengirim seluruh isi produk sebagai satu JSON di field `payload`; validasi isinya di service. */
function parsePayload(formData: FormData): { ok: true; input: unknown } | { ok: false } {
	const raw = formData.get('payload');
	if (typeof raw !== 'string') return { ok: false };
	try {
		return { ok: true, input: JSON.parse(raw) as unknown };
	} catch {
		return { ok: false };
	}
}

export async function createProductAction(_prevState: FormState, formData: FormData): Promise<FormState> {
	await requireRole('admin');
	const payload = parsePayload(formData);
	if (!payload.ok) return INVALID_FORM;

	try {
		await createProduct(payload.input);
	} catch (error) {
		return toFormState(error);
	}

	revalidateProductPages();
	redirect('/admin');
}

export async function updateProductAction(
	productId: string,
	_prevState: FormState,
	formData: FormData,
): Promise<FormState> {
	await requireRole('admin');
	const payload = parsePayload(formData);
	if (!payload.ok) return INVALID_FORM;

	try {
		await updateProduct(productId, payload.input);
	} catch (error) {
		return toFormState(error);
	}

	revalidateProductPages();
	redirect('/admin');
}

export async function deleteProductAction(productId: string): Promise<FormState> {
	await requireRole('admin');

	try {
		await deleteProduct(productId);
	} catch (error) {
		return toFormState(error);
	}

	revalidateProductPages();
	redirect('/admin');
}
