import { notFound } from 'next/navigation';
import { AddToCartForm } from '@/components/shop/add-to-cart-form';
import { ButtonLink } from '@/components/ui';
import { getSession } from '@/lib/session';
import { getCatalogProduct } from '@/server/catalog';

export default async function ProductPage({ params }: PageProps<'/produk/[id]'>) {
	const { id } = await params;
	const product = await getCatalogProduct(id);
	if (!product) notFound();
	const session = await getSession();

	return (
		<main className="mx-auto w-full max-w-5xl px-6 py-8">
			<h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
			{product.description ? <p className="mt-2 whitespace-pre-line text-zinc-600">{product.description}</p> : null}
			<section className="mt-8 max-w-xl" aria-label="Beli produk">
				{!session ? (
					<ButtonLink href="/masuk">Masuk untuk berbelanja</ButtonLink>
				) : session.user.role === 'admin' ? (
					<p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
						Admin tidak bisa berbelanja. Masuk sebagai pembeli untuk menambahkan produk ke keranjang.
					</p>
				) : (
					<AddToCartForm
						variants={product.variants.map((variant) => ({
							id: variant.id,
							name: variant.name,
							price: variant.price,
							stock: variant.stock,
						}))}
					/>
				)}
			</section>
		</main>
	);
}
