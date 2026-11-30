import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { cartItems, carts, products, variants } from '@/db/schema';
import { AppError, parseInput } from './errors';
import { quantitySchema } from './schemas';

export type CartLine = {
	id: string;
	variantId: string;
	productId: string;
	productName: string;
	variantName: string;
	price: number;
	stock: number;
	qty: number;
	subtotal: number;
	/** true bila qty melebihi stok saat ini; pembayaran akan ditolak sampai qty diturunkan atau stok ditambah. */
	exceedsStock: boolean;
};

async function ensureCartId(userId: string) {
	await db.insert(carts).values({ userId }).onConflictDoNothing({ target: carts.userId });
	const [cart] = await db.select({ id: carts.id }).from(carts).where(eq(carts.userId, userId));
	return cart.id;
}

/** Keranjang milik pengguna; total dihitung di backend dari harga varian saat ini. */
export async function getCart(userId: string) {
	const rows = await db
		.select({
			id: cartItems.id,
			variantId: variants.id,
			productId: products.id,
			productName: products.name,
			variantName: variants.name,
			price: variants.price,
			stock: variants.stock,
			qty: cartItems.qty,
		})
		.from(cartItems)
		.innerJoin(carts, eq(carts.id, cartItems.cartId))
		.innerJoin(variants, eq(variants.id, cartItems.variantId))
		.innerJoin(products, eq(products.id, variants.productId))
		.where(and(eq(carts.userId, userId), isNull(variants.deletedAt), isNull(products.deletedAt)))
		.orderBy(asc(products.name), asc(variants.name));

	const lines: CartLine[] = rows.map((row) => ({
		...row,
		subtotal: row.price * row.qty,
		exceedsStock: row.qty > row.stock,
	}));
	const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
	const itemCount = lines.reduce((sum, line) => sum + line.qty, 0);
	return { lines, total, itemCount };
}

export async function getCartCount(userId: string) {
	const [row] = await db
		.select({ count: sql<number>`coalesce(sum(${cartItems.qty}), 0)` })
		.from(cartItems)
		.innerJoin(carts, eq(carts.id, cartItems.cartId))
		.innerJoin(variants, eq(variants.id, cartItems.variantId))
		.where(and(eq(carts.userId, userId), isNull(variants.deletedAt)));
	return Number(row.count);
}

async function findActiveVariant(variantId: string) {
	const [row] = await db
		.select({ id: variants.id, stock: variants.stock, productName: products.name, variantName: variants.name })
		.from(variants)
		.innerJoin(products, eq(products.id, variants.productId))
		.where(and(eq(variants.id, variantId), isNull(variants.deletedAt), isNull(products.deletedAt)));
	if (!row) throw new AppError('Varian tidak ditemukan atau sudah tidak dijual.');
	return row;
}

function assertWithinStock(variant: { stock: number; productName: string; variantName: string }, qty: number) {
	if (variant.stock === 0) {
		throw new AppError(`Stok ${variant.productName} - ${variant.variantName} habis.`);
	}
	if (qty > variant.stock) {
		throw new AppError(`Stok ${variant.productName} - ${variant.variantName} hanya tersisa ${variant.stock}.`);
	}
}

/** Menambah varian ke keranjang; qty digabung bila varian sudah ada. Batas stok di sini hanya untuk UX. */
export async function addToCart(userId: string, variantId: string, qty: unknown) {
	const amount = parseInput(quantitySchema, qty);
	const variant = await findActiveVariant(variantId);
	const cartId = await ensureCartId(userId);

	const [existing] = await db
		.select({ qty: cartItems.qty })
		.from(cartItems)
		.where(and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId)));
	const next = (existing?.qty ?? 0) + amount;
	if (next > 99) throw new AppError('Jumlah maksimal 99 per item.');
	assertWithinStock(variant, next);

	await db
		.insert(cartItems)
		.values({ cartId, variantId, qty: next })
		.onConflictDoUpdate({ target: [cartItems.cartId, cartItems.variantId], set: { qty: next } });
}

async function findOwnItem(userId: string, itemId: string) {
	const [item] = await db
		.select({ id: cartItems.id, variantId: cartItems.variantId })
		.from(cartItems)
		.innerJoin(carts, eq(carts.id, cartItems.cartId))
		.where(and(eq(cartItems.id, itemId), eq(carts.userId, userId)));
	if (!item) throw new AppError('Item keranjang tidak ditemukan.');
	return item;
}

export async function setCartItemQty(userId: string, itemId: string, qty: unknown) {
	const amount = parseInput(quantitySchema, qty);
	const item = await findOwnItem(userId, itemId);
	const variant = await findActiveVariant(item.variantId);
	assertWithinStock(variant, amount);
	await db.update(cartItems).set({ qty: amount }).where(eq(cartItems.id, item.id));
}

export async function removeCartItem(userId: string, itemId: string) {
	const item = await findOwnItem(userId, itemId);
	await db.delete(cartItems).where(eq(cartItems.id, item.id));
}
