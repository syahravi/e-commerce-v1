'use server';

import { revalidatePath } from 'next/cache';
import { toFormState, type FormState } from '@/lib/action';
import { requireRole } from '@/lib/session';
import { addToCart, removeCartItem, setCartItemQty } from '@/server/cart';

/** FormState dengan pesan sukses opsional (dipakai form "Tambah ke Keranjang"). */
export type CartActionState = FormState & { ok?: string };

const INVALID_REQUEST: FormState = { error: 'Permintaan tidak valid.' };

// Navbar menampilkan jumlah item keranjang, jadi layout ikut di-revalidate.
function revalidateCart() {
	revalidatePath('/keranjang');
	revalidatePath('/', 'layout');
}

export async function addToCartAction(variantId: unknown, qty: unknown): Promise<CartActionState> {
	const user = await requireRole('buyer');
	if (typeof variantId !== 'string') return INVALID_REQUEST;
	try {
		await addToCart(user.id, variantId, qty);
	} catch (error) {
		return toFormState(error);
	}
	revalidateCart();
	return { ok: 'Ditambahkan ke keranjang.' };
}

export async function setCartItemQtyAction(itemId: unknown, qty: unknown): Promise<FormState> {
	const user = await requireRole('buyer');
	if (typeof itemId !== 'string') return INVALID_REQUEST;
	try {
		await setCartItemQty(user.id, itemId, qty);
	} catch (error) {
		return toFormState(error);
	}
	revalidateCart();
	return {};
}

export async function removeCartItemAction(itemId: unknown): Promise<FormState> {
	const user = await requireRole('buyer');
	if (typeof itemId !== 'string') return INVALID_REQUEST;
	try {
		await removeCartItem(user.id, itemId);
	} catch (error) {
		return toFormState(error);
	}
	revalidateCart();
	return {};
}
