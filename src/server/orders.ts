import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { cartItems, carts, orderItems, orders, products, variants, type OrderStatus } from '@/db/schema';
import { AppError } from './errors';
import { writeTransaction, type Tx } from './tx';

export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;

/**
 * Checkout: pesanan `pending` dibuat dari keranjang. Total dihitung dari harga varian di database
 * (bukan dari klien), nama dan harga di-snapshot ke `order_items`, dan keranjang dikosongkan
 * dalam transaksi yang sama. Stok TIDAK dikurangi dan TIDAK direservasi di sini.
 */
export async function checkout(userId: string): Promise<string> {
	return writeTransaction(async (tx) => {
		// Statement pertama adalah tulis: mengunci penulis lain sebelum keranjang dibaca.
		const [order] = await tx.insert(orders).values({ userId, total: 0 }).returning({ id: orders.id });

		const lines = await tx
			.select({
				variantId: variants.id,
				productName: products.name,
				variantName: variants.name,
				price: variants.price,
				qty: cartItems.qty,
			})
			.from(cartItems)
			.innerJoin(carts, eq(carts.id, cartItems.cartId))
			.innerJoin(variants, eq(variants.id, cartItems.variantId))
			.innerJoin(products, eq(products.id, variants.productId))
			.where(and(eq(carts.userId, userId), isNull(variants.deletedAt), isNull(products.deletedAt)))
			.orderBy(asc(products.name), asc(variants.name));
		if (lines.length === 0) throw new AppError('Keranjang kosong atau semua itemnya sudah tidak dijual.');

		await tx.insert(orderItems).values(
			lines.map((line) => ({
				orderId: order.id,
				variantId: line.variantId,
				productName: line.productName,
				variantName: line.variantName,
				unitPrice: line.price,
				qty: line.qty,
				subtotal: line.price * line.qty,
			})),
		);
		const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
		await tx.update(orders).set({ total }).where(eq(orders.id, order.id));

		const [cart] = await tx.select({ id: carts.id }).from(carts).where(eq(carts.userId, userId));
		await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
		return order.id;
	});
}

async function rejectUnlessPending(
	tx: Tx,
	userId: string,
	orderId: string,
	action: 'bayar' | 'batalkan',
): Promise<never> {
	const [order] = await tx
		.select({ status: orders.status })
		.from(orders)
		.where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
	if (!order) throw new AppError('Pesanan tidak ditemukan.');
	if (order.status === 'paid')
		throw new AppError(`Pesanan ini sudah dibayar, tidak bisa di${action === 'bayar' ? 'bayar lagi' : 'batalkan'}.`);
	if (order.status === 'cancelled')
		throw new AppError(`Pesanan ini sudah dibatalkan, tidak bisa di${action === 'bayar' ? 'bayar' : 'batalkan lagi'}.`);
	throw new AppError('Pesanan tidak dalam status Menunggu Pembayaran.');
}

/**
 * "Simulasi Bayar Berhasil". Satu transaksi:
 * 1. `pending` → `paid` (statement tulis pertama; nol baris berarti sudah dibayar/dibatalkan → ditolak);
 * 2. stok tiap varian dipotong dengan `WHERE stock >= qty`; nol baris berarti stok kurang → seluruh
 *    transaksi di-rollback, pesanan tetap `pending`, dan stok tidak berubah sama sekali.
 */
export async function payOrder(userId: string, orderId: string) {
	await writeTransaction(async (tx) => {
		const paid = await tx
			.update(orders)
			.set({ status: 'paid', paidAt: new Date() })
			.where(and(eq(orders.id, orderId), eq(orders.userId, userId), eq(orders.status, 'pending')))
			.returning({ id: orders.id });
		if (paid.length === 0) return rejectUnlessPending(tx, userId, orderId, 'bayar');

		const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
		for (const item of items) {
			const decremented = await tx
				.update(variants)
				.set({ stock: sql`${variants.stock} - ${item.qty}` })
				.where(and(eq(variants.id, item.variantId), sql`${variants.stock} >= ${item.qty}`))
				.returning({ id: variants.id });
			if (decremented.length > 0) continue;

			const [current] = await tx
				.select({ stock: variants.stock })
				.from(variants)
				.where(eq(variants.id, item.variantId));
			throw new AppError(
				`Stok ${item.productName} - ${item.variantName} tidak cukup: tersisa ${current?.stock ?? 0}, diminta ${item.qty}. ` +
					'Pembayaran ditolak dan stok tidak berubah.',
			);
		}
	});
}

/** "Simulasi Batalkan Pesanan": hanya dari `pending`; stok tidak berubah karena belum pernah dipotong. */
export async function cancelOrder(userId: string, orderId: string) {
	await writeTransaction(async (tx) => {
		const cancelled = await tx
			.update(orders)
			.set({ status: 'cancelled', cancelledAt: new Date() })
			.where(and(eq(orders.id, orderId), eq(orders.userId, userId), eq(orders.status, 'pending')))
			.returning({ id: orders.id });
		if (cancelled.length === 0) return rejectUnlessPending(tx, userId, orderId, 'batalkan');
	});
}

export async function listOrders(userId: string): Promise<(Order & { itemCount: number })[]> {
	const rows = await db
		.select({ order: orders, itemCount: sql<number>`coalesce(sum(${orderItems.qty}), 0)` })
		.from(orders)
		.leftJoin(orderItems, eq(orderItems.orderId, orders.id))
		.where(eq(orders.userId, userId))
		.groupBy(orders.id)
		.orderBy(desc(orders.createdAt));
	return rows.map((row) => ({ ...row.order, itemCount: Number(row.itemCount) }));
}

/** Pesanan milik pengguna; `null` bila tidak ada atau milik orang lain. */
export async function getOrder(userId: string, orderId: string) {
	const [order] = await db
		.select()
		.from(orders)
		.where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
	if (!order) return null;
	const items = await db
		.select()
		.from(orderItems)
		.where(eq(orderItems.orderId, orderId))
		.orderBy(asc(orderItems.productName), asc(orderItems.variantName));
	return { order, items };
}

export type { OrderStatus };
