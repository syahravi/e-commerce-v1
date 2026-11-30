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

Total harga, validasi status, dan cek stok dilakukan di backend. Stok varian hanya berkurang pada "Simulasi Bayar Berhasil", dalam satu transaksi dengan perubahan status pesanan.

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
npm run db:migrate
npm run dev
```

Lokal memakai file SQLite (`file:local.db`), tanpa akun Turso.

## Skrip

| Skrip                             | Fungsi                               |
| --------------------------------- | ------------------------------------ |
| `npm run dev` / `build` / `start` | Next.js                              |
| `npm run typecheck`               | `tsc --noEmit`                       |
| `npm run lint`                    | ESLint                               |
| `npm run format` / `format:check` | Prettier                             |
| `npm run db:generate`             | Buat migrasi dari `src/db/schema.ts` |
| `npm run db:migrate`              | Terapkan migrasi                     |
| `npm run db:seed`                 | Isi akun demo dan data contoh        |
