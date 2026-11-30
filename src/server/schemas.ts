import { z } from 'zod';

export const variantInputSchema = z.object({
	id: z.string().min(1).optional(),
	name: z.string().trim().min(1, 'Nama varian wajib diisi.').max(50, 'Nama varian maksimal 50 karakter.'),
	price: z
		.number({ error: 'Harga harus berupa angka.' })
		.int('Harga harus bilangan bulat (rupiah).')
		.min(1, 'Harga harus lebih dari 0.')
		.max(100_000_000, 'Harga terlalu besar.'),
	stock: z
		.number({ error: 'Stok harus berupa angka.' })
		.int('Stok harus bilangan bulat.')
		.min(0, 'Stok tidak boleh negatif.')
		.max(1_000_000, 'Stok terlalu besar.'),
});

export const productInputSchema = z
	.object({
		name: z.string().trim().min(1, 'Nama produk wajib diisi.').max(100, 'Nama produk maksimal 100 karakter.'),
		description: z.string().trim().max(1000, 'Deskripsi maksimal 1000 karakter.'),
		variants: z.array(variantInputSchema).min(1, 'Produk wajib punya minimal satu varian.'),
	})
	.superRefine((value, ctx) => {
		const seen = new Set<string>();
		for (const variant of value.variants) {
			const key = variant.name.toLowerCase();
			if (seen.has(key)) {
				ctx.addIssue({ code: 'custom', message: `Nama varian "${variant.name}" dipakai dua kali.` });
			}
			seen.add(key);
		}
	});

export type ProductInput = z.infer<typeof productInputSchema>;

export const quantitySchema = z
	.number({ error: 'Jumlah harus berupa angka.' })
	.int('Jumlah harus bilangan bulat.')
	.min(1, 'Jumlah minimal 1.')
	.max(99, 'Jumlah maksimal 99 per item.');
