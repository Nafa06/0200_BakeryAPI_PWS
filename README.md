# Bakery API PWS + Swagger

REST API manajemen pesanan Bakery berbasis Express.js, Sequelize ORM, dan PostgreSQL dengan autentikasi JWT + refresh token, RBAC (`ADMIN` / `USER`), 5 entitas berelasi (`users`, `kategori`, `katalog`, `biaya_tambahan`, `pesanan` + pivot `pesanan_biaya`), 5 fitur CRUDS lengkap, serta dokumentasi OpenAPI 3.0.3 (Swagger UI).

## Menjalankan di lokal

1. Clone repository `0200_BakeryAPI_PWS`, lalu buka di VS Code.
2. Jalankan `npm install` (atau `npm ci`).
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi PostgreSQL (`DB_USER`, `DB_PASS`, `DB_DATABASE`, `DB_HOST`, `DB_PORT`, `DB_DIALECT`), `JWT_SECRET`, `JWT_EXPIRES`, `JWT_REFRESH_SECRET`, dan `JWT_REFRESH_EXPIRES`. Pastikan database sudah dibuat.
4. Generate dokumen OpenAPI: `npm run docs`.
5. Isi data awal (termasuk akun ADMIN & USER): `npm run seed`.
6. Jalankan smoke test: `npm test`.
7. Jalankan server: `npm run dev` (atau `npm start`).
8. Buka `http://localhost:3000/api-docs` untuk Swagger UI dan `http://localhost:3000/openapi.json` untuk JSON OpenAPI.

## Pengujian melalui Swagger UI

1. Untuk menguji hak akses penuh (`ADMIN`), buka `POST /login`, klik **Try it out**, masukkan `admin@bakery.com` / `Admin123!` (hasil `npm run seed`), lalu salin nilai `token` dan `refreshToken`.
   *(Untuk uji RBAC `USER`, gunakan `POST /register` atau login `user@bakery.com` / `User123!` — endpoint tulis master data akan mengembalikan `403`.)*
2. Klik tombol **Authorize**, tempel access `token` saja (tanpa awalan `Bearer `), klik **Authorize**, lalu **Close**.
3. Uji `GET /kategori`, `GET /katalog`, dan `GET /biaya-tambahan` (coba juga parameter query `?search=`), atau tambahkan data baru lewat `POST`.
4. Tambahkan pesanan lewat `POST /pesanan` dengan `katalog_id` dan `biaya_ids` yang sudah ada. Contoh:

```json
{
  "pelanggan": "Budi Santoso",
  "kontak": "081234567890",
  "rincian": "Kue Tart 16cm tema bunga dengan topping buah",
  "deadline": "2030-12-25",
  "katalog_id": 1,
  "biaya_ids": [2]
}