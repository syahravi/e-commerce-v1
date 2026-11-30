import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createProductWithVariants, createUser, setupTestDb, statusOf, stockOf, type TestCtx } from './helpers';

let ctx: TestCtx;
before(async () => {
	ctx = await setupTestDb();
});
after(() => ctx.cleanup());

async function orderFor(userId: string, lines: [variantId: string, qty: number][]) {
	for (const [variantId, qty] of lines) await ctx.cart.addToCart(userId, variantId, qty);
	return ctx.orders.checkout(userId);
}

describe('checkout', () => {
	it('membuat pesanan pending, menghitung total dari database, dan tidak mengubah stok', async () => {
		const buyer = await createUser(ctx, 'Co');
		const { variantIds } = await createProductWithVariants(ctx, 'Co-Balm', [
			{ name: 'Almond', price: 89_000, stock: 10 },
			{ name: 'Tutti Fruity', price: 75_000, stock: 5 },
		]);
		const orderId = await orderFor(buyer, [
			[variantIds['Almond'], 2],
			[variantIds['Tutti Fruity'], 1],
		]);

		const detail = await ctx.orders.getOrder(buyer, orderId);
		assert.equal(detail?.order.status, 'pending');
		assert.equal(detail?.order.total, 2 * 89_000 + 75_000);
		assert.equal(detail?.items.length, 2);
		assert.equal(await stockOf(ctx, variantIds['Almond']), 10);
		assert.equal(await stockOf(ctx, variantIds['Tutti Fruity']), 5);
		assert.equal((await ctx.cart.getCart(buyer)).lines.length, 0, 'keranjang dikosongkan');
	});

	it('menyimpan snapshot harga: perubahan harga kemudian tidak mengubah pesanan lama', async () => {
		const buyer = await createUser(ctx, 'Snap');
		const { productId, variantIds } = await createProductWithVariants(ctx, 'Snap-Scrub', [
			{ name: 'Vanilla', price: 50_000, stock: 5 },
		]);
		const orderId = await orderFor(buyer, [[variantIds['Vanilla'], 2]]);

		await ctx.products.updateProduct(productId, {
			name: 'Snap-Scrub Baru',
			description: '',
			variants: [{ id: variantIds['Vanilla'], name: 'Vanilla', price: 99_000, stock: 5 }],
		});

		const detail = await ctx.orders.getOrder(buyer, orderId);
		assert.equal(detail?.order.total, 100_000);
		assert.equal(detail?.items[0].unitPrice, 50_000);
		assert.equal(detail?.items[0].productName, 'Snap-Scrub');
	});

	it('menolak keranjang kosong', async () => {
		const buyer = await createUser(ctx, 'Empty');
		await assert.rejects(() => ctx.orders.checkout(buyer), /Keranjang kosong/);
	});
});

describe('simulasi bayar', () => {
	it('memotong stok varian yang dibeli saja dan mengubah status menjadi paid', async () => {
		const buyer = await createUser(ctx, 'Pay');
		const { variantIds } = await createProductWithVariants(ctx, 'Pay-Clay', [
			{ name: 'Green Tea', price: 65_000, stock: 10 },
			{ name: 'Lavender', price: 65_000, stock: 7 },
		]);
		const orderId = await orderFor(buyer, [[variantIds['Green Tea'], 3]]);
		await ctx.orders.payOrder(buyer, orderId);

		assert.equal(await statusOf(ctx, orderId), 'paid');
		assert.equal(await stockOf(ctx, variantIds['Green Tea']), 7);
		assert.equal(await stockOf(ctx, variantIds['Lavender']), 7, 'varian lain tidak berubah');
	});

	it('menolak bayar dua kali dan stok hanya terpotong sekali', async () => {
		const buyer = await createUser(ctx, 'Twice');
		const { variantIds } = await createProductWithVariants(ctx, 'Twice-Balm', [
			{ name: 'Almond', price: 10_000, stock: 10 },
		]);
		const orderId = await orderFor(buyer, [[variantIds['Almond'], 4]]);
		await ctx.orders.payOrder(buyer, orderId);
		await assert.rejects(() => ctx.orders.payOrder(buyer, orderId), /sudah dibayar/);
		assert.equal(await stockOf(ctx, variantIds['Almond']), 6);
	});

	it('menolak seluruh pembayaran bila stok satu varian kurang: pesanan tetap pending, tidak ada potongan parsial', async () => {
		const buyer = await createUser(ctx, 'Short');
		const { variantIds } = await createProductWithVariants(ctx, 'Short-Balm', [
			{ name: 'Cukup', price: 10_000, stock: 10 },
			{ name: 'Kurang', price: 10_000, stock: 5 },
		]);
		const orderId = await orderFor(buyer, [
			[variantIds['Cukup'], 2],
			[variantIds['Kurang'], 5],
		]);
		// Stok varian "Kurang" dikurangi pihak lain setelah checkout (mis. pesanan lain sudah dibayar).
		await ctx.products.updateProduct((await ctx.products.listProducts()).find((p) => p.name === 'Short-Balm')!.id, {
			name: 'Short-Balm',
			description: '',
			variants: [
				{ id: variantIds['Cukup'], name: 'Cukup', price: 10_000, stock: 10 },
				{ id: variantIds['Kurang'], name: 'Kurang', price: 10_000, stock: 3 },
			],
		});

		await assert.rejects(
			() => ctx.orders.payOrder(buyer, orderId),
			/Short-Balm - Kurang tidak cukup: tersisa 3, diminta 5/,
		);
		assert.equal(await statusOf(ctx, orderId), 'pending');
		assert.equal(await stockOf(ctx, variantIds['Cukup']), 10, 'varian yang cukup tidak ikut terpotong');
		assert.equal(await stockOf(ctx, variantIds['Kurang']), 3);
	});

	it('dua pesanan berebut stok terakhir: tepat satu yang berhasil, stok tidak negatif', async () => {
		const a = await createUser(ctx, 'RaceA');
		const b = await createUser(ctx, 'RaceB');
		const { variantIds } = await createProductWithVariants(ctx, 'Race-Balm', [
			{ name: 'Almond', price: 10_000, stock: 3 },
		]);
		const orderA = await orderFor(a, [[variantIds['Almond'], 2]]);
		const orderB = await orderFor(b, [[variantIds['Almond'], 2]]);

		const results = await Promise.allSettled([ctx.orders.payOrder(a, orderA), ctx.orders.payOrder(b, orderB)]);
		assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
		const rejected = results.find((r) => r.status === 'rejected');
		assert.match(String(rejected?.status === 'rejected' && rejected.reason), /tidak cukup/);
		assert.equal(await stockOf(ctx, variantIds['Almond']), 1);
	});

	it('pembayaran paralel untuk pesanan yang sama hanya memotong stok sekali', async () => {
		const buyer = await createUser(ctx, 'Par');
		const { variantIds } = await createProductWithVariants(ctx, 'Par-Balm', [
			{ name: 'Almond', price: 10_000, stock: 10 },
		]);
		const orderId = await orderFor(buyer, [[variantIds['Almond'], 4]]);

		const results = await Promise.allSettled(Array.from({ length: 5 }, () => ctx.orders.payOrder(buyer, orderId)));
		assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
		assert.equal(await stockOf(ctx, variantIds['Almond']), 6);
	});
});

describe('simulasi batal', () => {
	it('membatalkan pesanan pending tanpa mengubah stok, lalu menolak dibayar', async () => {
		const buyer = await createUser(ctx, 'Cancel');
		const { variantIds } = await createProductWithVariants(ctx, 'Cancel-Balm', [
			{ name: 'Almond', price: 10_000, stock: 10 },
		]);
		const orderId = await orderFor(buyer, [[variantIds['Almond'], 4]]);
		await ctx.orders.cancelOrder(buyer, orderId);

		assert.equal(await statusOf(ctx, orderId), 'cancelled');
		assert.equal(await stockOf(ctx, variantIds['Almond']), 10);
		await assert.rejects(() => ctx.orders.payOrder(buyer, orderId), /sudah dibatalkan/);
		assert.equal(await stockOf(ctx, variantIds['Almond']), 10);
	});

	it('menolak membatalkan pesanan yang sudah dibayar', async () => {
		const buyer = await createUser(ctx, 'CancelPaid');
		const { variantIds } = await createProductWithVariants(ctx, 'CancelPaid-Balm', [
			{ name: 'Almond', price: 10_000, stock: 10 },
		]);
		const orderId = await orderFor(buyer, [[variantIds['Almond'], 1]]);
		await ctx.orders.payOrder(buyer, orderId);
		await assert.rejects(() => ctx.orders.cancelOrder(buyer, orderId), /sudah dibayar/);
		assert.equal(await statusOf(ctx, orderId), 'paid');
	});
});

describe('otorisasi pesanan', () => {
	it('pengguna lain tidak bisa melihat, membayar, atau membatalkan pesanan milik orang lain', async () => {
		const owner = await createUser(ctx, 'Owner');
		const intruder = await createUser(ctx, 'Intruder');
		const { variantIds } = await createProductWithVariants(ctx, 'Idor-Balm', [
			{ name: 'Almond', price: 10_000, stock: 10 },
		]);
		const orderId = await orderFor(owner, [[variantIds['Almond'], 1]]);

		assert.equal(await ctx.orders.getOrder(intruder, orderId), null);
		await assert.rejects(() => ctx.orders.payOrder(intruder, orderId), /tidak ditemukan/);
		await assert.rejects(() => ctx.orders.cancelOrder(intruder, orderId), /tidak ditemukan/);
		assert.equal(await statusOf(ctx, orderId), 'pending');
		assert.equal(await stockOf(ctx, variantIds['Almond']), 10);
	});
});
