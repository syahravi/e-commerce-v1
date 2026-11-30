import Link from 'next/link';
import { PageHeader } from '@/components/ui';
import { formatRupiah } from '@/lib/format';
import { listCatalog } from '@/server/catalog';

export default async function CatalogPage() {
	const catalog = await listCatalog();

	return (
		<main className="mx-auto w-full max-w-5xl px-6 py-8">
			<PageHeader title="Katalog" />
			{catalog.length === 0 ? (
				<p className="text-zinc-600">Belum ada produk yang tersedia.</p>
			) : (
				<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{catalog.map((product) => {
						const minPrice = Math.min(...product.variants.map((variant) => variant.price));
						const soldOut = product.variants.every((variant) => variant.stock === 0);
						return (
							<li key={product.id}>
								<Link
									href={`/produk/${product.id}`}
									className="flex h-full flex-col gap-2 rounded-lg border border-zinc-200 p-4 hover:border-zinc-400"
								>
									<h2 className="text-lg font-semibold">{product.name}</h2>
									{product.description ? (
										<p className="line-clamp-2 text-sm text-zinc-600">{product.description}</p>
									) : null}
									<p className="mt-auto pt-2 text-sm font-medium">Mulai dari {formatRupiah(minPrice)}</p>
									{soldOut ? <p className="text-sm text-red-700">Stok habis</p> : null}
								</Link>
							</li>
						);
					})}
				</ul>
			)}
		</main>
	);
}
