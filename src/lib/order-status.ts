import type { OrderStatus } from '@/db/schema';

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
	pending: 'Menunggu Pembayaran',
	paid: 'Dibayar',
	cancelled: 'Dibatalkan',
};
