import { db } from '@/db';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function errorText(error: unknown): string {
	if (!(error instanceof Error)) return '';
	const code = 'code' in error ? String(error.code) : '';
	return `${code} ${error.message} ${errorText(error.cause)}`;
}

function isBusy(error: unknown) {
	return /SQLITE_BUSY|database is locked/i.test(errorText(error));
}

function delay(ms: number) {
	const { promise, resolve } = Promise.withResolvers<void>();
	setTimeout(resolve, ms);
	return promise;
}

/**
 * Transaksi tulis. Drizzle (libSQL) membuka transaksi `deferred` dan mengabaikan opsi `behavior`,
 * jadi setiap transaksi WAJIB dimulai dengan statement tulis (itu yang mengunci penulis lain).
 * SQLITE_BUSY dicoba ulang beberapa kali dengan jeda singkat.
 */
export async function writeTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
	for (let attempt = 1; ; attempt++) {
		try {
			return await db.transaction(fn);
		} catch (error) {
			if (attempt >= 6 || !isBusy(error)) throw error;
			await delay(25 * attempt);
		}
	}
}

export type { Tx };
