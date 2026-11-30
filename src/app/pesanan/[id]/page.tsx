import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OrderActions } from '@/components/shop/order-actions';
import { StatusBadge } from '@/components/ui';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { ORDER_STATUS_LABEL } from '@/lib/order-status';
import { requireRole } from '@/lib/session';
import { getOrder } from '@/server/orders';

const STATUS_NOTE = {
	paid: 'Pembayaran berhasil, stok sudah dikurangi.',
	cancelled: 'Pesanan dibatalkan, stok tidak berubah.',
} as const;

export default async function OrderDetailPage({ params }: PageProps<'/pesanan/[id]'>) {
	const user = await requireRole('buyer');
	const { id } = await params;
	const result = await getOrder(user.id, id);
	if (!result) notFound();
	const { order, items } = result;

	return (
		<main className="mx-auto w-full max-w-5xl px-6 py-8">
			<Link href="/pesanan" className="text-sm text-zinc-600 underline">
				Kembali ke Pesanan
			</Link>
			<div className="mt-3 mb-6 flex flex-wrap items-center gap-3">
				<h1 className="text-2xl font-semibold tracking-tight">Pesanan {order.id.slice(0, 8).toUpperCase()}</h1>
				<StatusBadge status={order.status} label={ORDER_STATUS_LABEL[order.status]} />
			</div>

			<dl className="mb-6 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-6">
				<dt className="text-zinc-600">Dibuat</dt>
				<dd>{formatDateTime(order.createdAt)}</dd>
				{order.paidAt ? (
					<>
						<dt className="text-zinc-600">Dibayar</dt>
						<dd>{formatDateTime(order.paidAt)}</dd>
					</>
				) : null}
				{order.cancelledAt ? (
					<>
						<dt className="text-zinc-600">Dibatalkan</dt>
						<dd>{formatDateTime(order.cancelledAt)}</dd>
					</>
				) : null}
			</dl>

			<div className="overflow-x-auto">
				<table className="w-full text-left text-sm">
					<thead className="border-b border-zinc-300 text-zinc-600">
						<tr>
							<th className="py-2 pr-4 font-medium">Produk - Varian</th>
							<th className="py-2 pr-4 font-medium">Harga Satuan</th>
							<th className="py-2 pr-4 font-medium">Jumlah</th>
							<th className="py-2 text-right font-medium">Subtotal</th>
						</tr>
					</thead>
					<tbody>
						{items.map((item) => (
							<tr key={item.id} className="border-b border-zinc-200">
								<td className="py-3 pr-4">
									{item.productName} - {item.variantName}
								</td>
								<td className="py-3 pr-4">{formatRupiah(item.unitPrice)}</td>
								<td className="py-3 pr-4">{item.qty}</td>
								<td className="py-3 text-right">{formatRupiah(item.subtotal)}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<p className="mt-4 text-right text-lg font-semibold">Total: {formatRupiah(order.total)}</p>

			<div className="mt-6">
				{order.status === 'pending' ? (
					<OrderActions orderId={order.id} />
				) : (
					<p className="text-sm text-zinc-700">{STATUS_NOTE[order.status]}</p>
				)}
			</div>
		</main>
	);
}
