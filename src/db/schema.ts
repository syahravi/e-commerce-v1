import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { user } from './auth-schema';

export * from './auth-schema';

export const ORDER_STATUSES = ['pending', 'paid', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const id = () =>
	text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
	integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`);

export const products = sqliteTable('products', {
	id: id(),
	name: text('name').notNull(),
	description: text('description').notNull().default(''),
	deletedAt: integer('deleted_at', { mode: 'timestamp' }),
	createdAt: createdAt(),
});

// Harga dan stok hanya hidup di varian, bukan di produk induk.
export const variants = sqliteTable(
	'variants',
	{
		id: id(),
		productId: text('product_id')
			.notNull()
			.references(() => products.id),
		name: text('name').notNull(),
		price: integer('price').notNull(),
		stock: integer('stock').notNull(),
		deletedAt: integer('deleted_at', { mode: 'timestamp' }),
		createdAt: createdAt(),
	},
	(t) => [
		// Unik hanya untuk varian aktif, supaya nama varian yang sudah dihapus bisa dipakai lagi.
		uniqueIndex('variants_product_name_uq')
			.on(t.productId, t.name)
			.where(sql`${t.deletedAt} is null`),
		check('variants_price_positive', sql`${t.price} > 0`),
		check('variants_stock_non_negative', sql`${t.stock} >= 0`),
	],
);

export const carts = sqliteTable('carts', {
	id: id(),
	userId: text('user_id')
		.notNull()
		.unique()
		.references(() => user.id, { onDelete: 'cascade' }),
	createdAt: createdAt(),
});

export const cartItems = sqliteTable(
	'cart_items',
	{
		id: id(),
		cartId: text('cart_id')
			.notNull()
			.references(() => carts.id, { onDelete: 'cascade' }),
		variantId: text('variant_id')
			.notNull()
			.references(() => variants.id),
		qty: integer('qty').notNull(),
	},
	(t) => [
		uniqueIndex('cart_items_cart_variant_uq').on(t.cartId, t.variantId),
		check('cart_items_qty_positive', sql`${t.qty} >= 1`),
	],
);

export const orders = sqliteTable(
	'orders',
	{
		id: id(),
		userId: text('user_id')
			.notNull()
			.references(() => user.id),
		status: text('status', { enum: ORDER_STATUSES }).notNull().default('pending'),
		total: integer('total').notNull(),
		createdAt: createdAt(),
		paidAt: integer('paid_at', { mode: 'timestamp' }),
		cancelledAt: integer('cancelled_at', { mode: 'timestamp' }),
	},
	(t) => [
		index('orders_user_idx').on(t.userId),
		check('orders_status_valid', sql`${t.status} in ('pending', 'paid', 'cancelled')`),
		check('orders_total_non_negative', sql`${t.total} >= 0`),
	],
);

// Snapshot nama dan harga saat checkout; perubahan harga kemudian tidak mengubah pesanan lama.
export const orderItems = sqliteTable(
	'order_items',
	{
		id: id(),
		orderId: text('order_id')
			.notNull()
			.references(() => orders.id, { onDelete: 'cascade' }),
		variantId: text('variant_id')
			.notNull()
			.references(() => variants.id),
		productName: text('product_name').notNull(),
		variantName: text('variant_name').notNull(),
		unitPrice: integer('unit_price').notNull(),
		qty: integer('qty').notNull(),
		subtotal: integer('subtotal').notNull(),
	},
	(t) => [index('order_items_order_idx').on(t.orderId), check('order_items_qty_positive', sql`${t.qty} >= 1`)],
);
