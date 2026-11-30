import { DeleteProductButton } from '@/components/admin/delete-product-button';
import { ButtonLink, PageHeader } from '@/components/ui';
import { formatRupiah } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { listProducts, type ProductWithVariants } from '@/server/products';
import { deleteProductAction } from './actions';

function priceRange(product: ProductWithVariants) {
	if (product.variants.length === 0) return '-';
	const prices = product.variants.map((variant) => variant.price);
	const min = Math.min(...prices);
	const max = Math.max(...prices);
	return min === max ? formatRupiah(min) : `${formatRupiah(min)} - ${formatRupiah(max)}`;
}

export default async function AdminPage() {
	await requireRole('admin');
	const products = await listProducts();

	return (
		<>
			<PageHeader title="Produk" actions={<ButtonLink href="/admin/produk/baru">Tambah Produk</ButtonLink>} />

			{products.length === 0 ? (
				<p className="rounded-md border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-600">
					Belum ada produk. Tambahkan produk pertama kamu.
				</p>
			) : (
				<div className="overflow-x-auto">
					<table className="w-full text-left text-sm">
						<thead className="border-b border-zinc-300 text-zinc-600">
							<tr>
								<th scope="col" className="py-2 pr-4 font-medium">
									Nama
								</th>
								<th scope="col" className="py-2 pr-4 font-medium">
									Varian
								</th>
								<th scope="col" className="py-2 pr-4 font-medium">
									Harga
								</th>
								<th scope="col" className="py-2 pr-4 font-medium">
									Total Stok
								</th>
								<th scope="col" className="py-2 text-right font-medium">
									Aksi
								</th>
							</tr>
						</thead>
						{products.map((product) => (
							<tbody key={product.id} className="border-b border-zinc-200 align-top">
								<tr>
									<th scope="row" className="py-3 pr-4 font-medium">
										{product.name}
									</th>
									<td className="py-3 pr-4">{product.variants.length}</td>
									<td className="py-3 pr-4">{priceRange(product)}</td>
									<td className="py-3 pr-4">{product.variants.reduce((total, variant) => total + variant.stock, 0)}</td>
									<td className="py-3">
										<div className="flex items-start justify-end gap-2">
											<ButtonLink href={`/admin/produk/${product.id}/ubah`} variant="secondary" className="px-3 py-1">
												Ubah
											</ButtonLink>
											<DeleteProductButton
												productName={product.name}
												action={deleteProductAction.bind(null, product.id)}
											/>
										</div>
									</td>
								</tr>
								<tr>
									<td colSpan={5} className="pb-3">
										<ul className="flex flex-col gap-1 rounded-md bg-zinc-50 px-3 py-2 text-zinc-700">
											{product.variants.map((variant) => (
												<li key={variant.id} className="flex flex-wrap justify-between gap-x-4">
													<span>{variant.name}</span>
													<span>
														Harga {formatRupiah(variant.price)} · Stok {variant.stock}
													</span>
												</li>
											))}
										</ul>
									</td>
								</tr>
							</tbody>
						))}
					</table>
				</div>
			)}
		</>
	);
}
