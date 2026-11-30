import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { products, variants } from '@/db/schema';
import type { ProductWithVariants } from './products';

/** Produk aktif yang punya minimal satu varian aktif. */
export async function listCatalog(): Promise<ProductWithVariants[]> {
	const rows = await db
		.select({ product: products, variant: variants })
		.from(products)
		.innerJoin(variants, and(eq(variants.productId, products.id), isNull(variants.deletedAt)))
		.where(isNull(products.deletedAt))
		.orderBy(desc(products.createdAt), asc(products.name), asc(variants.name));

	const byId = new Map<string, ProductWithVariants>();
	for (const { product, variant } of rows) {
		const entry = byId.get(product.id) ?? { ...product, variants: [] };
		entry.variants.push(variant);
		byId.set(product.id, entry);
	}
	return [...byId.values()];
}

export async function getCatalogProduct(productId: string): Promise<ProductWithVariants | null> {
	const rows = await db
		.select({ product: products, variant: variants })
		.from(products)
		.innerJoin(variants, and(eq(variants.productId, products.id), isNull(variants.deletedAt)))
		.where(and(eq(products.id, productId), isNull(products.deletedAt)))
		.orderBy(asc(variants.name));
	if (rows.length === 0) return null;
	return { ...rows[0].product, variants: rows.map((row) => row.variant) };
}
