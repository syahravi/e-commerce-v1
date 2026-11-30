# PRD: Mini E-Commerce Skincare

Sumber: "Tes Teknis Fullstack Developer" (batas pengumpulan 28 Nov 2026, waktu pengerjaan 3 hari). Dokumen ini menguraikan instruksi tes menjadi kebutuhan yang bisa diuji. Pekerjaan yang belum selesai dicatat di issue/PR repo ini, bukan di Notion.

## 1. Tujuan

Prototipe e-commerce skincare dengan dua peran (Admin dan Pembeli). Penilaian ada di logika bisnis, integritas data dan transaksi, validasi backend, dan stabilitas deployment. UI cukup standar.

## 2. Peran dan hak akses

| Peran   | Akses                                                            |
| ------- | ---------------------------------------------------------------- |
| Admin   | CRUD produk dan varian; semua halaman dan API `/admin`           |
| Pembeli | Katalog, keranjang, checkout, daftar dan detail pesanan miliknya |

- FR-A1: login berbasis role.
- FR-A2: halaman dan API Admin menolak Pembeli (403) dan tamu (401/redirect). Penolakan di backend, bukan hanya menyembunyikan menu.
- FR-A3: Pembeli hanya melihat dan mengubah keranjang dan pesanan miliknya (cegah IDOR; `userId` dari sesi, bukan dari input).

## 3. Kebutuhan fungsional

### 3.1 Produk dan varian (Admin)

- FR-P1: CRUD produk induk (nama, deskripsi). Contoh data: Cleansing Balm, Body Scrub, Clay Cleanser.
- FR-P2: tiap produk punya minimal satu varian rasa/aroma (contoh: Almond, Tutti Fruity). Produk tanpa varian ditolak.
- FR-P3: harga dan stok hanya ada di varian, tidak di produk induk. Harga integer rupiah > 0, stok integer >= 0, nama varian unik per produk.
- FR-P4: daftar produk menampilkan jumlah varian, rentang harga, dan total stok.
- FR-P5: produk atau varian yang pernah dipesan tidak dihapus keras (soft delete), supaya riwayat pesanan utuh.

### 3.2 Katalog dan keranjang (Pembeli)

- FR-C1: daftar dan detail produk dengan pilihan varian beserta harga dan status stok.
- FR-C2: item keranjang mengacu ke varian.
- FR-C3: ubah qty (integer >= 1) dan hapus item. Menambah varian yang sama menggabungkan qty.
- FR-C4: keranjang disimpan di server, per pengguna.
- FR-C5: qty boleh dibatasi sesuai stok sebagai petunjuk UX. Jaminan stok hanya di langkah bayar.

### 3.3 Checkout dan pesanan

- FR-O1: checkout membuat pesanan berstatus Menunggu Pembayaran. Stok tidak berubah.
- FR-O2: backend menghitung total. Nama produk, nama varian, dan harga di-snapshot ke item pesanan.
- FR-O3: keranjang dikosongkan dalam transaksi yang sama dengan pembuatan pesanan.
- FR-O4: halaman detail pesanan menampilkan item, total, status, dan dua tombol saat status Menunggu Pembayaran: "Simulasi Bayar Berhasil" dan "Simulasi Batalkan Pesanan".
- FR-O5: daftar pesanan milik Pembeli.

### 3.4 Aturan stok (inti penilaian)

Simulasi Bayar Berhasil berjalan dalam satu transaksi database:

1. Ubah status `pending` ke `paid` dengan `UPDATE ... WHERE status = 'pending'` sebagai statement pertama. Nol baris berarti pesanan sudah dibayar atau dibatalkan: tolak.
2. Untuk tiap item: `UPDATE variants SET stock = stock - :qty WHERE id = :id AND stock >= :qty`. Nol baris berarti stok kurang: rollback seluruh transaksi dan tampilkan pesan informatif (varian, stok tersisa, jumlah diminta).
3. Semua sukses: status `paid`.

Simulasi Batalkan Pesanan: `pending` ke `cancelled`, stok tidak berubah. Hanya valid dari `pending`.

```
pending --bayar (stok cukup)--> paid       [final]
   |
   +--batal--> cancelled                   [final]
```

Transisi lain ditolak: bayar pesanan batal, batal pesanan terbayar, bayar dua kali.

## 4. Kebutuhan non-fungsional

- Total harga, validasi status, dan cek stok hanya di backend.
- Dua pembayaran bersamaan untuk stok terakhir: tepat satu yang sukses. Stok tidak pernah negatif (`CHECK (stock >= 0)`).
- Integritas: foreign key, transaksi, snapshot harga.
- Password di-hash; otorisasi per endpoint dan per Server Action.
- Deploy publik untuk frontend, backend, dan database; bisa diuji di browser.

## 5. Model data (untuk ERD)

```
users(id, name, email UNIQUE, role[admin|buyer], created_at)         -- Better Auth: user, session, account, verification
products(id, name, description, deleted_at, created_at)
variants(id, product_id FK, name, price, stock CHECK >= 0, deleted_at, UNIQUE(product_id, name))
carts(id, user_id FK UNIQUE)
cart_items(id, cart_id FK, variant_id FK, qty, UNIQUE(cart_id, variant_id))
orders(id, user_id FK, status[pending|paid|cancelled], total, created_at, paid_at, cancelled_at)
order_items(id, order_id FK, variant_id FK, product_name, variant_name, unit_price, qty, subtotal)
```

## 6. Deliverable (README.md)

1. URL aplikasi live.
2. Akun demo: Admin dan Pembeli.
3. ERD.
4. Catatan arsitektur: stack dan alokasi hosting FE, BE, DB.

## 7. Keputusan yang sudah diambil

| Hal            | Keputusan                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Framework      | Next.js 16 (App Router), Server Actions dan Route Handlers; tanpa Hono                                                   |
| ORM / DB       | Drizzle ORM + Turso (libSQL), akses lewat `@libsql/client`                                                               |
| Auth           | Better Auth, email dan password, role `admin` / `buyer`                                                                  |
| Hosting        | Vercel Hobby (FE + BE satu deployment), Turso Cloud free (DB)                                                            |
| Transaksi stok | `db.transaction` dengan statement tulis pertama (Drizzle libSQL membuka transaksi `deferred` dan mengabaikan `behavior`) |

Sudah dibuktikan dengan tes lokal (`tests/orders.test.ts`, SQLite file): dua pembayaran paralel hanya memotong stok sekali dan tidak ada potongan parsial. Belum dibuktikan di Turso Cloud: foreign key aktif dan perilaku konkurensi di sana.
