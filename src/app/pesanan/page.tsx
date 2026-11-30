import Link from 'next/link';
import { ButtonLink, PageHeader, StatusBadge } from '@/components/ui';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { ORDER_STATUS_LABEL } from '@/lib/order-status';
import { requireRole } from '@/lib/session';
import { listOrders } from '@/server/orders';

export default async function OrdersPage() {
	const user = await requireRole('buyer');
	const orders = await listOrders(user.id);

	return (
		<main className="mx-auto w-full max-w-5xl px-6 py-8">
			<PageHeader title="Pesanan Saya" />
			{orders.length === 0 ? (
				<div className="flex flex-col items-start gap-4">
					<p className="text-zinc-600">Kamu belum punya pesanan.</p>
					<ButtonLink href="/">Lihat Katalog</ButtonLink>
				</div>
			) : (
				<div className="overflow-x-auto">
					<table className="w-full text-left text-sm">
						<thead className="border-b border-zinc-300 text-zinc-600">
							<tr>
								<th className="py-2 pr-4 font-medium">Nomor Pesanan</th>
								<th className="py-2 pr-4 font-medium">Tanggal</th>
								<th className="py-2 pr-4 font-medium">Jumlah Item</th>
								<th className="py-2 pr-4 font-medium">Total</th>
								<th className="py-2 pr-4 font-medium">Status</th>
								<th className="py-2 font-medium">
									<span className="sr-only">Aksi</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{orders.map((order) => (
								<tr key={order.id} className="border-b border-zinc-200">
									<td className="py-3 pr-4 font-mono">{order.id.slice(0, 8).toUpperCase()}</td>
									<td className="py-3 pr-4">{formatDateTime(order.createdAt)}</td>
									<td className="py-3 pr-4">{order.itemCount}</td>
									<td className="py-3 pr-4">{formatRupiah(order.total)}</td>
									<td className="py-3 pr-4">
										<StatusBadge status={order.status} label={ORDER_STATUS_LABEL[order.status]} />
									</td>
									<td className="py-3">
										<Link href={`/pesanan/${order.id}`} className="font-medium underline">
											Lihat
										</Link>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</main>
	);
}
