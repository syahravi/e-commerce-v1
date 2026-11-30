import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { cartItems, products, variants } from '@/db/schema';
import { AppError, parseInput } from './errors';
import { productInputSchema } from './schemas';
import { writeTransaction } from './tx';

export type Variant = typeof variants.$inferSelect;
export type ProductWithVariants = typeof products.$inferSelect & { variants: Variant[] };

/** Produk aktif beserta varian aktifnya (untuk panel Admin). */
export async function listProducts(): Promise<ProductWithVariants[]> {
	const rows = await db
		.select({ product: products, variant: variants })
		.from(products)
		.leftJoin(variants, and(eq(variants.productId, products.id), isNull(variants.deletedAt)))
		.where(isNull(products.deletedAt))
		.orderBy(desc(products.createdAt), asc(products.name), asc(variants.name));

	const byId = new Map<string, ProductWithVariants>();
	for (const { product, variant } of rows) {
		const entry = byId.get(product.id) ?? { ...product, variants: [] };
		if (variant) entry.variants.push(variant);
		byId.set(product.id, entry);
	}
	return [...byId.values()];
}

export async function getProduct(productId: string): Promise<ProductWithVariants | null> {
	const rows = await db
		.select({ product: products, variant: variants })
		.from(products)
		.leftJoin(variants, and(eq(variants.productId, products.id), isNull(variants.deletedAt)))
		.where(and(eq(products.id, productId), isNull(products.deletedAt)))
		.orderBy(asc(variants.name));
	if (rows.length === 0) return null;
	return { ...rows[0].product, variants: rows.flatMap((row) => (row.variant ? [row.variant] : [])) };
}

function mapConstraintError(error: unknown): never {
	if (error instanceof AppError) throw error;
	const text = error instanceof Error ? `${error.message} ${String(error.cause ?? '')}` : '';
	if (/UNIQUE/i.test(text)) throw new AppError('Nama varian harus unik dalam satu produk.');
	if (/CHECK/i.test(text)) throw new AppError('Harga atau stok tidak valid.');
	throw error;
}

export async function createProduct(input: unknown) {
	const data = parseInput(productInputSchema, input);
	try {
		return await writeTransaction(async (tx) => {
			const [product] = await tx
				.insert(products)
				.values({ name: data.name, description: data.description })
				.returning({ id: products.id });
			await tx
				.insert(variants)
				.values(data.variants.map((v) => ({ productId: product.id, name: v.name, price: v.price, stock: v.stock })));
			return product.id;
		});
	} catch (error) {
		mapConstraintError(error);
	}
}

/**
 * Perbarui produk dan variannya sekaligus. Varian dengan `id` diubah, tanpa `id` ditambah,
 * dan varian aktif yang tidak ada di input dihapus (soft delete) beserta isi keranjangnya.
 */
export async function updateProduct(productId: string, input: unknown) {
	const data = parseInput(productInputSchema, input);
	try {
		await writeTransaction(async (tx) => {
			const updated = await tx
				.update(products)
				.set({ name: data.name, description: data.description })
				.where(and(eq(products.id, productId), isNull(products.deletedAt)))
				.returning({ id: products.id });
			if (updated.length === 0) throw new AppError('Produk tidak ditemukan.');

			const existing = await tx
				.select({ id: variants.id })
				.from(variants)
				.where(and(eq(variants.productId, productId), isNull(variants.deletedAt)));
			const existingIds = new Set(existing.map((v) => v.id));
			const keptIds = new Set<string>();
			for (const v of data.variants) {
				if (!v.id) continue;
				if (!existingIds.has(v.id)) throw new AppError('Varian tidak ditemukan pada produk ini.');
				keptIds.add(v.id);
			}

			const removedIds = [...existingIds].filter((id) => !keptIds.has(id));
			if (removedIds.length > 0) {
				await tx.update(variants).set({ deletedAt: new Date() }).where(inArray(variants.id, removedIds));
				await tx.delete(cartItems).where(inArray(cartItems.variantId, removedIds));
			}
			for (const v of data.variants) {
				if (v.id) {
					await tx.update(variants).set({ name: v.name, price: v.price, stock: v.stock }).where(eq(variants.id, v.id));
				} else {
					await tx.insert(variants).values({ productId, name: v.name, price: v.price, stock: v.stock });
				}
			}
		});
	} catch (error) {
		mapConstraintError(error);
	}
}

/** Soft delete: pesanan lama tetap utuh karena menyimpan snapshot nama dan harga. */
export async function deleteProduct(productId: string) {
	await writeTransaction(async (tx) => {
		const deleted = await tx
			.update(products)
			.set({ deletedAt: new Date() })
			.where(and(eq(products.id, productId), isNull(products.deletedAt)))
			.returning({ id: products.id });
		if (deleted.length === 0) throw new AppError('Produk tidak ditemukan.');

		const own = await tx.select({ id: variants.id }).from(variants).where(eq(variants.productId, productId));
		const ids = own.map((v) => v.id);
		if (ids.length === 0) return;
		await tx
			.update(variants)
			.set({ deletedAt: new Date() })
			.where(and(inArray(variants.id, ids), isNull(variants.deletedAt)));
		await tx.delete(cartItems).where(inArray(cartItems.variantId, ids));
	});
}
