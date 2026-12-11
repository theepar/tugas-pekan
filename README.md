# Pustaka

Pustaka adalah aplikasi pengelolaan perpustakaan kampus dengan frontend React dan Bootstrap 5. Backend NestJS menyediakan REST API untuk data buku yang disimpan di PostgreSQL melalui Prisma ORM. Pada Pekan 13, Pustaka memakai Google Gemini untuk mengubah catatan buku menjadi draf yang bisa diperiksa dan diedit sebelum disimpan.

## Struktur Proyek

```
.
├── backend/       NestJS, Prisma, dan skema database
├── frontend/      React, Bootstrap, dan Vite
└── README.md
```

## Fitur

- Katalog buku dari database: pencarian, filter status, tambah buku, ubah status (pinjamkan/kembalikan), dan hapus.
- Dashboard dengan ringkasan koleksi: total buku, tersedia, dan dipinjam.
- Data tersimpan permanen di PostgreSQL dan tetap ada setelah server di-restart.
- Endpoint dengan query lanjutan: filter buku (`where`) dan statistik (`count`, `groupBy`).
- Validasi input serta pesan gagal dan berhasil.
- Navigasi responsif untuk mobile dan desktop.
- Draf metadata buku dari teks bebas melalui Google Gemini, dengan login khusus fitur AI, validasi hasil, dan konfirmasi simpan oleh pengguna.

## Teknologi

React 19, Bootstrap 5, React Icons, Axios, Vite 8, NestJS 12, TypeScript, PostgreSQL 16, dan Prisma ORM 6.

Bootstrap digunakan karena menyediakan grid responsif, tabel, serta form yang sesuai untuk halaman administrasi perpustakaan.

## Menjalankan Aplikasi

Gunakan Node.js 22.12 atau versi lebih baru yang kompatibel dan server PostgreSQL.

### Database

Siapkan server PostgreSQL, database, dan akun database. Sesuaikan `DATABASE_URL` dengan host, port, nama database, dan akun PostgreSQL yang digunakan. Tabel dibuat melalui migrasi Prisma.

### Backend

```bash
cd backend
npm ci
```

Salin [`.env.example`](backend/.env.example) menjadi `backend/.env`, lalu isi variabel berikut.

| Variabel | Nilai |
| --- | --- |
| `DATABASE_URL` | URL koneksi PostgreSQL sesuai konfigurasi lokal |
| `AUTH_SECRET` | Secret acak minimal 32 karakter untuk menandatangani token sesi AI |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Kredensial untuk masuk ke fitur AI |
| `GEMINI_API_KEY` | API key dari Google AI Studio. Simpan hanya di `backend/.env` |
| `GEMINI_MODEL` | Model Gemini. Nilai bawaan `gemini-flash-latest` |

Buat `AUTH_SECRET` baru dengan perintah berikut. Ganti kredensial admin contoh dengan milik sendiri.

```bash
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Jalankan migrasi dan isi data contoh dari folder `backend`.

```bash
npx prisma migrate dev
npx prisma db seed
```

Jalankan backend:

```bash
npm run dev
```

API tersedia pada `http://127.0.0.1:3002/api`. Perubahan kode backend memerlukan restart `npm run dev` agar TypeScript dibangun ulang.

### Frontend

Buka terminal lain:

```bash
cd frontend
npm ci
npm run dev
```

Buka alamat yang ditampilkan Vite. Vite meneruskan request `/api` ke backend melalui proxy. Jika port 5173 sudah digunakan, Vite memilih port berikutnya.

## Draf Buku dengan Gemini

1. Buka **Tambah buku**, isi kredensial admin yang diatur di `backend/.env`, lalu klik **Masuk AI**.
2. Masukkan catatan buku sepanjang 5–1000 karakter, misalnya `Buku Clean Code karya Robert C. Martin terbit tahun 2008 tentang praktik terbaik penulisan kode.`
3. Klik **Buat Draf AI**. Periksa judul, penulis, tahun, kategori, dan peringatan jika ada nilai pengganti.
4. Edit kolom jika perlu, lalu klik **Simpan buku** untuk menulis ke PostgreSQL.

Browser mengirim teks dan token Bearer ke `POST /api/ai/parse-book`. NestJS memeriksa token dan input sebelum mengirim teks ke Gemini. `AiService` menyertakan API key hanya pada request backend ke Gemini. `normalizeBookDraft()` memeriksa setiap field hasil Gemini dan memberi nilai pengganti jika formatnya tidak valid. Respons ke browser berisi `draft`, `warnings`, `usedFallback`, `provider`, dan `model`.

Draf hanya mengisi form. Pengguna memeriksa ketepatan metadata sebelum menyimpan lewat `POST /api/books`. Saat Gemini gagal, form tetap dapat diisi secara manual.

## Endpoint API

| Metode | Endpoint           | Fungsi                                                          |
| ------ | ------------------ | --------------------------------------------------------------- |
| GET    | `/api/books`       | Daftar buku. Filter opsional: `search`, `category`, `available` |
| GET    | `/api/books/stats` | Total, tersedia, dipinjam, dan jumlah per kategori              |
| GET    | `/api/books/:id`   | Satu buku                                                       |
| POST   | `/api/books`       | Menambahkan buku                                                |
| PUT    | `/api/books/:id`   | Mengganti data buku                                             |
| DELETE | `/api/books/:id`   | Menghapus buku                                                  |
| POST   | `/api/auth/login` | Menerima `username` dan `password`, lalu mengembalikan token sesi AI |
| GET    | `/api/auth/me` | Memeriksa token Bearer dan mengembalikan pengguna sesi AI |
| POST   | `/api/ai/parse-book` | Menerima `{ "text": "..." }` dan token Bearer, lalu mengembalikan draf buku |

Contoh filter: `GET /api/books?category=Pemrograman&available=true&search=clean`

Endpoint buku mengembalikan `400` untuk input tidak valid, `404` jika buku tidak ditemukan, dan `503` jika database tidak dapat diakses. Endpoint AI mengembalikan `201` untuk draf berhasil, `400` untuk input tidak valid, `401` untuk token yang tidak valid atau tidak tersedia, `502` untuk kegagalan respons Gemini termasuk key yang ditolak, dan `503` saat layanan AI tidak tersedia.

## Prisma ORM

Backend memakai Prisma Client untuk membaca dan menulis data ke PostgreSQL.

| Bagian          | Lokasi                                                                          |
| --------------- | ------------------------------------------------------------------------------- |
| Model data      | [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma) (model `Book`)   |
| Migrasi         | [`backend/prisma/migrations`](backend/prisma/migrations)                        |
| Data contoh     | [`backend/prisma/seed.js`](backend/prisma/seed.js)                              |
| Provider Prisma | [`backend/src/prisma`](backend/src/prisma) (`PrismaModule` dan `PrismaService`) |
| Service buku    | [`backend/src/books/books.service.ts`](backend/src/books/books.service.ts)      |

Model `Book` (tabel `books`): `id`, `title`, `author`, `year`, `category`, `available`, dan `createdAt`.

`PrismaService` (extends `PrismaClient`) diekspor oleh `PrismaModule`, diimpor oleh `BooksModule`, lalu disuntikkan ke `BooksService`. Controller hanya memanggil service, jadi controller tidak bergantung pada Prisma. Error Prisma diterjemahkan di [`run-query.ts`](backend/src/prisma/run-query.ts): `P2002` menjadi 409, `P2025` menjadi 404, dan kegagalan koneksi menjadi 503.

Perintah yang dipakai (dari folder `backend`):

```bash
npx prisma migrate dev --name init   # membuat database pustaka_prisma dan tabel books
npx prisma db seed                   # mengisi 6 buku contoh
npx prisma studio                    # melihat isi tabel di browser
```

## Pemeriksaan dan Build

```bash
cd frontend
npm run lint
npm run build

cd ../backend
npm run build
```

### Pengujian Pekan 13

| Skenario | Hasil yang diharapkan |
| --- | --- |
| Buat draf dari deskripsi buku lengkap | HTTP `201`. Form terisi dan katalog baru berubah setelah **Simpan buku** |
| Akses endpoint AI tanpa token | HTTP `401` |
| Kirim teks kurang dari 5 karakter dengan token valid | HTTP `400` |
| Ganti sementara `GEMINI_API_KEY` dengan nilai yang tidak valid dan mulai ulang backend | HTTP `502` dan pesan kesalahan di form. Pulihkan key dan mulai ulang backend setelah pengujian |
| Kirim teks yang meminta model mengabaikan tugas ekstraksi | Respons berisi objek draf terstruktur. Form menampilkan peringatan saat backend menggunakan nilai pengganti |

Diagram arsitektur, tangkapan layar pengujian, dan pembahasan OWASP tersedia dalam PDF pengumpulan `Laporan_AI_Pustaka_103022400016.pdf`.
