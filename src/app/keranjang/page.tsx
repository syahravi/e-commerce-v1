import { CartLineControls } from '@/components/shop/cart-line-controls';
import { CheckoutButton } from '@/components/shop/checkout-button';
import { ButtonLink, PageHeader } from '@/components/ui';
import { formatRupiah } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { getCart } from '@/server/cart';

export default async function CartPage() {
	const user = await requireRole('buyer');
	const cart = await getCart(user.id);

	return (
		<main className="mx-auto w-full max-w-5xl px-6 py-8">
			<PageHeader title="Keranjang" />
			{cart.lines.length === 0 ? (
				<div className="flex flex-col items-start gap-4">
					<p className="text-zinc-600">Keranjang kamu masih kosong.</p>
					<ButtonLink href="/">Lihat Katalog</ButtonLink>
				</div>
			) : (
				<div className="flex flex-col gap-6">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-zinc-300 text-zinc-600">
								<tr>
									<th className="py-2 pr-4 font-medium">Produk - Varian</th>
									<th className="py-2 pr-4 font-medium">Harga</th>
									<th className="py-2 pr-4 font-medium">Jumlah</th>
									<th className="py-2 text-right font-medium">Subtotal</th>
								</tr>
							</thead>
							{cart.lines.map((line) => (
								<tbody key={line.id} className="border-b border-zinc-200">
									<tr>
										<td className="py-3 pr-4 align-top">
											{line.productName} - {line.variantName}
										</td>
										<td className="py-3 pr-4 align-top">{formatRupiah(line.price)}</td>
										<td className="py-3 pr-4 align-top">
											<CartLineControls
												itemId={line.id}
												qty={line.qty}
												label={`${line.productName} - ${line.variantName}`}
											/>
										</td>
										<td className="py-3 text-right align-top">{formatRupiah(line.subtotal)}</td>
									</tr>
									{line.exceedsStock ? (
										<tr>
											<td colSpan={4} className="pb-3 text-sm text-amber-800">
												Jumlah melebihi stok yang tersedia ({line.stock}). Pembayaran akan ditolak sampai jumlah
												diturunkan.
											</td>
										</tr>
									) : null}
								</tbody>
							))}
						</table>
					</div>
					<div className="flex flex-col items-end gap-4">
						<p className="text-lg font-semibold">Total: {formatRupiah(cart.total)}</p>
						<CheckoutButton />
					</div>
				</div>
			)}
		</main>
	);
}
