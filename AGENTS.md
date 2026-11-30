# E-Commerce Skincare (tes teknis Fullstack Developer)

Mini e-commerce skincare dengan dua peran (Admin dan Pembeli). Admin mengelola produk dan varian (harga dan stok di varian); Pembeli menjelajah katalog, mengisi keranjang, checkout, dan mensimulasikan pembayaran. Uraian lengkap: `docs/PRD.md`.

## Development

Semua perintah lewat `rtk`.

- `rtk npm run dev`: dev server (butuh `.env`, salin dari `.env.example`; lokal memakai `file:local.db`)
- `rtk npm run build`, `rtk npm run start`
- `rtk npm run typecheck`, `rtk npm run lint`, `rtk npm run format:check` (`rtk npm run format` untuk menulis)
- `rtk npm run db:generate` (buat migrasi dari `src/db/schema.ts`), `rtk npm run db:migrate`, `rtk npm run db:seed`, `rtk npm run db:setup` (migrate + seed), `rtk npm test` (node:test, DB SQLite sementara per file)
- Migrasi dan seed ke Turso: set `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN` di shell (env shell menang atas `.env`), lalu `rtk npm run db:setup`. Seed idempoten.
- Stack: Next.js 16 (App Router), Drizzle ORM + libSQL (Turso), Better Auth, Tailwind v4. Tidak memakai Hono; mutasi lewat Server Actions dan Route Handlers.
- Tabel Better Auth ada di `src/db/auth-schema.ts` (dihasilkan CLI; regenerasi dengan `npx @better-auth/cli generate` bila konfigurasi `src/lib/auth.ts` berubah). Tabel domain di `src/db/schema.ts`.
- npm 11 memblokir install script: `esbuild` sudah disetujui di `allowScripts`. Paket baru dengan install script perlu `npm approve-scripts <pkg>` lalu `npm rebuild <pkg>`.
- Cache Components dan Partial Prefetching sengaja dimatikan di `next.config.ts` (default template menyalakannya): halaman membaca DB dan sesi di setiap request, dan dengan Cache Components kueri DB tanpa API request ikut di-prerender saat build sehingga datanya membeku. Jangan menyalakannya tanpa mengaudit setiap halaman.
- Layer server ada di `src/server/*` (products, catalog, cart, orders; validasi zod di `schemas.ts`, galat aman-tampil lewat `AppError`). UI hanya memanggil layer ini; Server Action selalu mulai dengan `requireRole(...)` dan mengambil `userId` dari sesi.

## Batas produk (jangan dilanggar)

- Total harga, validasi status, dan cek stok hanya di backend.
- Stok varian hanya berkurang saat "Simulasi Bayar Berhasil". Checkout tidak mereservasi stok.
- Pembayaran dalam satu transaksi (`payOrder` di `src/server/orders.ts`): statement pertama `UPDATE orders SET status='paid' ... WHERE status='pending'`, lalu `UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?` per item; nol baris berarti rollback dan error informatif. Drizzle (libSQL) membuka transaksi `deferred` dan mengabaikan `behavior`, jadi setiap `writeTransaction` WAJIB dimulai dengan statement tulis.
- Status hanya `pending` → `paid` atau `pending` → `cancelled`. Bayar dua kali, bayar pesanan batal, dan batal pesanan terbayar ditolak.
- Pengecekan role admin di Route Handler dan Server Action, bukan hanya di middleware/`proxy.ts`. Query keranjang dan pesanan selalu memfilter `userId` dari sesi.
- Uang disimpan sebagai integer rupiah. Harga dan nama di `order_items` adalah snapshot.

## Bahasa dan format (dari Konteks › Bahasa & tone)

- UI Indonesia, satu register ("kamu", tanpa mencampur "Anda"); `<html lang="id">`; tanpa emoji; tanpa sisa boilerplate English.
- Rupiah `Rp300.000` (tanpa spasi, titik ribuan), tanggal `DD/MM/YYYY`, jam `HH:mm`.
- Identifier English, komentar kode Indonesia, pesan commit English (Conventional Commits, huruf kecil, satu baris).

## Konteks lintas proyek

Konvensi lintas proyek Syahravi ada di Notion, halaman "Konteks":
https://app.notion.com/p/syahravi/Konteks-422a8d79be748108a83cd8e4574c05f6
Akses lewat Notion API, token di env `NOTION_API_TOKEN` (cara pakai: Konteks › Meta › "AGENTS.md — Konteks"). Jangan menulis nilai token ke file, log, atau pesan.

- Catatan proyek ini: halaman "E-Commerce Skincare (tes teknis)" di database Projects (https://app.notion.com/p/E-Commerce-Skincare-tes-teknis-428a8d79be748121b56ad5d1895f53c2)
- Wajib dibaca: Bahasa › "Bahasa & tone", Teknis › "Stack default", Teknis › "Konvensi kode". Teknis › "Deploy Cloudflare" tidak berlaku (deploy ke Vercel). Brand syahravi.id tidak dipakai: ini tes teknis dengan UI standar.
- Kalau aturan Konteks bertentangan dengan repo ini, Konteks yang menang. Fakta proyek (stack, versi, token desain, domain) tetap dari repo; selisihnya dilaporkan. Kalau aturan Konteks dinilai keliru, tetap ikuti, lalu sampaikan kritik membangun dan saran yang didukung riset (sumber ditautkan) ke user.
- Akhir sesi: kalau fakta proyek berubah atau ada temuan selisih, perbarui halaman proyek ini di Notion lewat API (Meta › "Alur proyek", "Penutup sesi"). Aturan lintas proyek tidak diubah langsung; usulan masuk "Keputusan terbuka".

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
