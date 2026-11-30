# Toko Skincare

Mini e-commerce skincare untuk tes teknis Fullstack Developer. Admin mengelola produk dan varian (harga dan stok di tingkat varian). Pembeli menjelajah katalog, mengisi keranjang, checkout, lalu mensimulasikan pembayaran. Uraian kebutuhan: [`docs/PRD.md`](docs/PRD.md).

## Akun demo

Dibuat oleh `npm run db:seed`. Link aplikasi live menyusul setelah deploy.

| Peran   | Email             | Password        |
| ------- | ----------------- | --------------- |
| Admin   | admin@toko.test   | `Admin#12345`   |
| Pembeli | pembeli@toko.test | `Pembeli#12345` |

## Arsitektur

| Komponen           | Pilihan                                                |
| ------------------ | ------------------------------------------------------ |
| Frontend + Backend | Next.js 16 (App Router, Server Actions), Tailwind v4   |
| ORM                | Drizzle ORM                                            |
| Database           | Turso (libSQL/SQLite)                                  |
| Auth               | Better Auth (email dan password, role `admin`/`buyer`) |
| Hosting FE + BE    | Vercel Hobby                                           |
| Hosting DB         | Turso Cloud (free)                                     |

Total harga, validasi status, dan cek stok dilakukan di backend (`src/server/*`). Stok varian hanya berkurang pada "Simulasi Bayar Berhasil", dalam satu transaksi dengan perubahan status pesanan.

## Fitur

| Peran   | Halaman                                                                                                        |
| ------- | -------------------------------------------------------------------------------------------------------------- |
| Publik  | `/` katalog, `/produk/[id]` detail dan pilihan varian, `/masuk`, `/daftar`                                     |
| Pembeli | `/keranjang` (ubah jumlah, hapus, checkout), `/pesanan`, `/pesanan/[id]` (Simulasi Bayar Berhasil / Batalkan)  |
| Admin   | `/admin` daftar produk, `/admin/produk/baru`, `/admin/produk/[id]/ubah` (produk dengan satu atau lebih varian) |

Aturan yang dijaga di backend dan diuji (`npm test`, 19 tes):

- Harga dan stok hanya ada di varian; produk tanpa varian, stok negatif, dan harga 0 ditolak.
- Checkout membuat pesanan `pending` dan tidak mengubah stok. Total dihitung dari harga di database, dan nama serta harga di-snapshot ke item pesanan.
- Bayar: status `pending` menjadi `paid` dan stok tiap varian dipotong dalam satu transaksi. Jika stok satu varian kurang, seluruh transaksi di-rollback (tidak ada potongan parsial) dan pesan error menyebut varian, stok tersisa, dan jumlah diminta.
- Dua pembayaran paralel untuk stok terakhir: tepat satu yang berhasil. Bayar dua kali untuk pesanan yang sama hanya memotong stok sekali.
- Pesanan yang sudah dibayar atau dibatalkan tidak bisa diubah lagi. Pembeli tidak bisa melihat atau mengubah pesanan dan keranjang milik orang lain.
- Halaman dan Server Action Admin menolak Pembeli dan tamu; role dicek di server, bukan hanya di `proxy.ts`.

## ERD

```mermaid
erDiagram
	user ||--o| carts : has
	user ||--o{ orders : places
	carts ||--o{ cart_items : contains
	variants ||--o{ cart_items : "added as"
	products ||--|{ variants : has
	orders ||--|{ order_items : contains
	variants ||--o{ order_items : "sold as"

	user {
		text id PK
		text email UK
		text role "admin | buyer"
	}
	products {
		text id PK
		text name
		text description
		int deleted_at
	}
	variants {
		text id PK
		text product_id FK
		text name "UK dengan product_id"
		int price "> 0"
		int stock ">= 0"
		int deleted_at
	}
	carts {
		text id PK
		text user_id FK, UK
	}
	cart_items {
		text id PK
		text cart_id FK
		text variant_id FK
		int qty ">= 1"
	}
	orders {
		text id PK
		text user_id FK
		text status "pending | paid | cancelled"
		int total
		int paid_at
		int cancelled_at
	}
	order_items {
		text id PK
		text order_id FK
		text variant_id FK
		text product_name "snapshot"
		text variant_name "snapshot"
		int unit_price "snapshot"
		int qty
		int subtotal
	}
```

Tabel `session`, `account`, dan `verification` dikelola Better Auth (`src/db/auth-schema.ts`).

## Menjalankan lokal

```bash
npm install
cp .env.example .env       # isi BETTER_AUTH_SECRET (openssl rand -base64 32)
npm run db:setup           # migrasi + seed (akun demo dan 3 produk)
npm run dev
```

Lokal memakai file SQLite (`file:local.db`), tanpa akun Turso.

## Deploy (Vercel + Turso)

1. Buat database libSQL di Turso (bukan engine "Turso" baru; proyek memakai `@libsql/client`). Catat URL `libsql://...` dan buat token database.
2. Migrasi dan seed dari mesin lokal. Env di shell menang atas `.env`, jadi `.env` lokal tidak perlu diubah:

   ```bash
   TURSO_DATABASE_URL=libsql://<db>-<org>.turso.io TURSO_AUTH_TOKEN=<token> npm run db:setup
   ```

   Seed idempoten: aman dijalankan ulang. Jalankan `db:migrate` lagi setiap ada migrasi baru di `drizzle/`.

3. Di Vercel, isi env var sebelum deploy: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `BETTER_AUTH_SECRET`, dan `BETTER_AUTH_URL` (URL produksi, `https://...`). Host deployment Vercel (`VERCEL_URL`, branch, dan domain produksi) otomatis dipercaya sebagai origin.
4. Pastikan **Deployment Protection / Vercel Authentication dimatikan** untuk deployment yang diuji, supaya aplikasi bisa dibuka tanpa login Vercel.

## Skrip

| Skrip                             | Fungsi                                          |
| --------------------------------- | ----------------------------------------------- |
| `npm run dev` / `build` / `start` | Next.js                                         |
| `npm test`                        | Tes aturan bisnis (node:test, SQLite sementara) |
| `npm run typecheck`               | `tsc --noEmit`                                  |
| `npm run lint`                    | ESLint                                          |
| `npm run format` / `format:check` | Prettier                                        |
| `npm run db:generate`             | Buat migrasi dari `src/db/schema.ts`            |
| `npm run db:migrate`              | Terapkan migrasi                                |
| `npm run db:seed`                 | Isi akun demo dan data contoh (idempoten)       |
| `npm run db:setup`                | `db:migrate` lalu `db:seed`                     |
