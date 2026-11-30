import { eq } from 'drizzle-orm';
import { auth, type Role } from '@/lib/auth';
import { db } from './index';
import { account, products, user, variants } from './schema';

const DEMO_USERS: { name: string; email: string; password: string; role: Role }[] = [
	{ name: 'Admin Demo', email: 'admin@toko.test', password: 'Admin#12345', role: 'admin' },
	{ name: 'Pembeli Demo', email: 'pembeli@toko.test', password: 'Pembeli#12345', role: 'buyer' },
];

const DEMO_PRODUCTS = [
	{
		name: 'Cleansing Balm',
		description: 'Balm pembersih wajah yang meluruhkan sunscreen dan makeup.',
		variants: [
			{ name: 'Almond', price: 89000, stock: 20 },
			{ name: 'Tutti Fruity', price: 89000, stock: 15 },
		],
	},
	{
		name: 'Body Scrub',
		description: 'Scrub tubuh untuk mengangkat sel kulit mati.',
		variants: [
			{ name: 'Vanilla', price: 75000, stock: 25 },
			{ name: 'Tutti Fruity', price: 79000, stock: 10 },
		],
	},
	{
		name: 'Clay Cleanser',
		description: 'Pembersih berbahan clay untuk kulit berminyak.',
		variants: [
			{ name: 'Green Tea', price: 65000, stock: 30 },
			// Stok sengaja tipis supaya skenario stok habis saat simulasi bayar mudah dicoba.
			{ name: 'Lavender', price: 65000, stock: 2 },
		],
	},
];

async function seedUsers() {
	const { password } = await auth.$context;
	for (const u of DEMO_USERS) {
		const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, u.email));
		if (existing) continue;

		const id = crypto.randomUUID();
		const now = new Date();
		const hash = await password.hash(u.password);
		// Satu transaksi: user tanpa akun kredensial tidak boleh tersisa.
		await db.transaction(async (tx) => {
			await tx.insert(user).values({ id, name: u.name, email: u.email, emailVerified: true, role: u.role });
			await tx.insert(account).values({
				id: crypto.randomUUID(),
				accountId: id,
				providerId: 'credential',
				userId: id,
				password: hash,
				updatedAt: now,
			});
		});
	}
}

async function seedProducts() {
	for (const p of DEMO_PRODUCTS) {
		const [existing] = await db.select({ id: products.id }).from(products).where(eq(products.name, p.name));
		if (existing) continue;

		await db.transaction(async (tx) => {
			const [created] = await tx
				.insert(products)
				.values({ name: p.name, description: p.description })
				.returning({ id: products.id });
			await tx.insert(variants).values(p.variants.map((v) => ({ ...v, productId: created.id })));
		});
	}
}

async function main() {
	await seedUsers();
	await seedProducts();
	console.log('seed selesai');
}

main()
	.then(() => process.exit(0))
	.catch((error) => {
		console.error(error);
		process.exit(1);
	});
