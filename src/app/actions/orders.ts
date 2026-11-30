'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { toFormState, type FormState } from '@/lib/action';
import { requireRole } from '@/lib/session';
import { cancelOrder, checkout, payOrder } from '@/server/orders';

const INVALID_REQUEST: FormState = { error: 'Permintaan tidak valid.' };

// Dipakai sebagai action `useActionState`; argumen state sebelumnya tidak dipakai.
export async function checkoutAction(_previous: FormState): Promise<FormState> {
	const user = await requireRole('buyer');
	let orderId: string;
	try {
		orderId = await checkout(user.id);
	} catch (error) {
		return toFormState(error);
	}
	revalidatePath('/keranjang');
	revalidatePath('/pesanan');
	revalidatePath('/', 'layout');
	redirect(`/pesanan/${orderId}`);
}

function revalidateOrder(orderId: string) {
	revalidatePath('/pesanan');
	revalidatePath('/pesanan/' + orderId);
	// Stok katalog berubah saat bayar, jadi layout (dan katalog) ikut di-revalidate.
	revalidatePath('/', 'layout');
}

export async function payOrderAction(orderId: unknown): Promise<FormState> {
	const user = await requireRole('buyer');
	if (typeof orderId !== 'string') return INVALID_REQUEST;
	try {
		await payOrder(user.id, orderId);
	} catch (error) {
		return toFormState(error);
	}
	revalidateOrder(orderId);
	return {};
}

export async function cancelOrderAction(orderId: unknown): Promise<FormState> {
	const user = await requireRole('buyer');
	if (typeof orderId !== 'string') return INVALID_REQUEST;
	try {
		await cancelOrder(user.id, orderId);
	} catch (error) {
		return toFormState(error);
	}
	revalidateOrder(orderId);
	return {};
}
