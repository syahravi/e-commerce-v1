import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type * as dbModule from '@/db';
import type * as schemaModule from '@/db/schema';
import type * as cartModule from '@/server/cart';
import type * as catalogModule from '@/server/catalog';
import type * as ordersModule from '@/server/orders';
import type * as productsModule from '@/server/products';

export interface TestCtx {
	db: typeof dbModule.db;
	schema: typeof schemaModule;
	products: typeof productsModule;
	cart: typeof cartModule;
	orders: typeof ordersModule;
	catalog: typeof catalogModule;
	cleanup(): void;
}

/**
 * Database SQLite sementara per file tes. `@/db` membaca env saat dimuat, jadi env harus diset
 * lebih dulu; karena itu modul aplikasi diimpor dinamis (impor statis akan lebih dulu dievaluasi).
 */
export async function setupTestDb(): Promise<TestCtx> {
	const dir = mkdtempSync(join(tmpdir(), 'toko-test-'));
	process.env.TURSO_DATABASE_URL = `file:${join(dir, 'test.db').replaceAll('\\', '/')}`;
	process.env.TURSO_AUTH_TOKEN = '';
	process.env.BETTER_AUTH_SECRET = 'test-secret-test-secret-test-secret-1234';

	const { db } = await import('@/db');
	await migrate(db, { migrationsFolder: join(process.cwd(), 'drizzle') });

	return {
		db,
		schema: await import('@/db/schema'),
		products: await import('@/server/products'),
		cart: await import('@/server/cart'),
		orders: await import('@/server/orders'),
		catalog: await import('@/server/catalog'),
		cleanup: () => {
			db.$client.close();
			// Windows kadang masih menahan file SQLite (transaksi membuka koneksi sendiri); direktori di
			// folder temp OS akan dibersihkan sistem, jadi kegagalan hapus tidak boleh menggagalkan tes.
			try {
				rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
			} catch {
				// diabaikan
			}
		},
	};
}

export async function createUser(ctx: TestCtx, name: string) {
	const id = crypto.randomUUID();
	await ctx.db
		.insert(ctx.schema.user)
		.values({ id, name, email: `${name.toLowerCase()}-${id}@test.local`, role: 'buyer' });
	return id;
}

/** Produk dengan varian; mengembalikan id produk dan id varian menurut nama. */
export async function createProductWithVariants(
	ctx: TestCtx,
	name: string,
	variants: { name: string; price: number; stock: number }[],
) {
	const productId = await ctx.products.createProduct({ name, description: '', variants });
	const product = await ctx.products.getProduct(productId!);
	const variantIds = Object.fromEntries(product!.variants.map((v) => [v.name, v.id]));
	return { productId: productId!, variantIds };
}

export async function stockOf(ctx: TestCtx, variantId: string) {
	const [row] = await ctx.db
		.select({ stock: ctx.schema.variants.stock })
		.from(ctx.schema.variants)
		.where(eq(ctx.schema.variants.id, variantId));
	return row.stock;
}

export async function statusOf(ctx: TestCtx, orderId: string) {
	const [row] = await ctx.db
		.select({ status: ctx.schema.orders.status })
		.from(ctx.schema.orders)
		.where(eq(ctx.schema.orders.id, orderId));
	return row.status;
}
