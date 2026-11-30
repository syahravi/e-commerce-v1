import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createProductWithVariants, createUser, setupTestDb, type TestCtx } from './helpers';

let ctx: TestCtx;
before(async () => {
	ctx = await setupTestDb();
});
after(() => ctx.cleanup());

describe('produk dan varian (validasi backend)', () => {
	it('menolak produk tanpa varian', async () => {
		await assert.rejects(
			() => ctx.products.createProduct({ name: 'Tanpa Varian', description: '', variants: [] }),
			/minimal satu varian/,
		);
	});

	it('menolak stok negatif, harga nol, dan nama varian kembar', async () => {
		await assert.rejects(
			() =>
				ctx.products.createProduct({ name: 'A', description: '', variants: [{ name: 'X', price: 1000, stock: -1 }] }),
			/Stok tidak boleh negatif/,
		);
		await assert.rejects(
			() => ctx.products.createProduct({ name: 'A', description: '', variants: [{ name: 'X', price: 0, stock: 1 }] }),
			/Harga harus lebih dari 0/,
		);
		await assert.rejects(
			() =>
				ctx.products.createProduct({
					name: 'A',
					description: '',
					variants: [
						{ name: 'Almond', price: 1000, stock: 1 },
						{ name: 'almond', price: 1000, stock: 1 },
					],
				}),
			/dipakai dua kali/,
		);
	});

	it('menyimpan harga dan stok per varian, bukan pada produk induk', async () => {
		const { productId } = await createProductWithVariants(ctx, 'Harga-Per-Varian', [
			{ name: 'Almond', price: 89_000, stock: 20 },
			{ name: 'Tutti Fruity', price: 95_000, stock: 4 },
		]);
		const product = await ctx.products.getProduct(productId);
		assert.deepEqual(
			product?.variants.map((v) => [v.name, v.price, v.stock]),
			[
				['Almond', 89_000, 20],
				['Tutti Fruity', 95_000, 4],
			],
		);
		assert.equal('price' in (product ?? {}), false);
		assert.equal('stock' in (product ?? {}), false);
	});

	it('menghapus varian membuangnya dari katalog dan keranjang; nama bisa dipakai lagi', async () => {
		const buyer = await createUser(ctx, 'DelVar');
		const { productId, variantIds } = await createProductWithVariants(ctx, 'Del-Balm', [
			{ name: 'Almond', price: 10_000, stock: 5 },
			{ name: 'Mint', price: 10_000, stock: 5 },
		]);
		await ctx.cart.addToCart(buyer, variantIds['Mint'], 1);

		await ctx.products.updateProduct(productId, {
			name: 'Del-Balm',
			description: '',
			variants: [{ id: variantIds['Almond'], name: 'Almond', price: 10_000, stock: 5 }],
		});
		assert.equal((await ctx.cart.getCart(buyer)).lines.length, 0);
		assert.deepEqual(
			(await ctx.catalog.getCatalogProduct(productId))?.variants.map((v) => v.name),
			['Almond'],
		);

		await ctx.products.updateProduct(productId, {
			name: 'Del-Balm',
			description: '',
			variants: [
				{ id: variantIds['Almond'], name: 'Almond', price: 10_000, stock: 5 },
				{ name: 'Mint', price: 12_000, stock: 2 },
			],
		});
		assert.equal((await ctx.catalog.getCatalogProduct(productId))?.variants.length, 2);
	});

	it('menghapus produk (soft delete) membuatnya hilang dari katalog tetapi pesanan lama tetap utuh', async () => {
		const buyer = await createUser(ctx, 'DelProd');
		const { productId, variantIds } = await createProductWithVariants(ctx, 'Gone-Balm', [
			{ name: 'Almond', price: 10_000, stock: 5 },
		]);
		await ctx.cart.addToCart(buyer, variantIds['Almond'], 2);
		const orderId = await ctx.orders.checkout(buyer);
		await ctx.products.deleteProduct(productId);

		assert.equal(await ctx.catalog.getCatalogProduct(productId), null);
		const detail = await ctx.orders.getOrder(buyer, orderId);
		assert.equal(detail?.items[0].productName, 'Gone-Balm');
		assert.equal(detail?.order.total, 20_000);
	});
});

describe('keranjang', () => {
	it('menggabungkan qty untuk varian yang sama dan menolak melebihi stok', async () => {
		const buyer = await createUser(ctx, 'Cart');
		const { variantIds } = await createProductWithVariants(ctx, 'Cart-Balm', [
			{ name: 'Almond', price: 10_000, stock: 3 },
		]);
		await ctx.cart.addToCart(buyer, variantIds['Almond'], 1);
		await ctx.cart.addToCart(buyer, variantIds['Almond'], 2);
		const cart = await ctx.cart.getCart(buyer);
		assert.equal(cart.lines[0].qty, 3);
		assert.equal(cart.total, 30_000);
		await assert.rejects(() => ctx.cart.addToCart(buyer, variantIds['Almond'], 1), /hanya tersisa 3/);
	});

	it('menolak varian stok 0 dan jumlah tidak valid', async () => {
		const buyer = await createUser(ctx, 'CartZero');
		const { variantIds } = await createProductWithVariants(ctx, 'Zero-Balm', [
			{ name: 'Habis', price: 10_000, stock: 0 },
		]);
		await assert.rejects(() => ctx.cart.addToCart(buyer, variantIds['Habis'], 1), /habis/);
		await assert.rejects(() => ctx.cart.addToCart(buyer, variantIds['Habis'], 0), /minimal 1/);
		await assert.rejects(() => ctx.cart.addToCart(buyer, variantIds['Habis'], 1.5), /bilangan bulat/);
	});

	it('mengubah dan menghapus item hanya untuk pemilik keranjang', async () => {
		const owner = await createUser(ctx, 'CartOwner');
		const intruder = await createUser(ctx, 'CartIntruder');
		const { variantIds } = await createProductWithVariants(ctx, 'Own-Balm', [
			{ name: 'Almond', price: 10_000, stock: 9 },
		]);
		await ctx.cart.addToCart(owner, variantIds['Almond'], 1);
		const itemId = (await ctx.cart.getCart(owner)).lines[0].id;

		await assert.rejects(() => ctx.cart.setCartItemQty(intruder, itemId, 5), /tidak ditemukan/);
		await assert.rejects(() => ctx.cart.removeCartItem(intruder, itemId), /tidak ditemukan/);
		await ctx.cart.setCartItemQty(owner, itemId, 4);
		assert.equal((await ctx.cart.getCart(owner)).lines[0].qty, 4);
		await ctx.cart.removeCartItem(owner, itemId);
		assert.equal((await ctx.cart.getCart(owner)).lines.length, 0);
	});
});
