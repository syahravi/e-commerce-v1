// Format tampilan dari Konteks › Bahasa & tone: `Rp300.000`, `DD/MM/YYYY`, `HH:mm`.
export function formatRupiah(amount: number) {
	return `Rp${amount.toLocaleString('id-ID')}`;
}

const dateTime = new Intl.DateTimeFormat('id-ID', {
	timeZone: 'Asia/Jakarta',
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23',
});

export function formatDateTime(date: Date) {
	const p = Object.fromEntries(dateTime.formatToParts(date).map((part) => [part.type, part.value]));
	return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}
