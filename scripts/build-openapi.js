const fs = require("fs");
const path = require("path");

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const jsonContent = (schema) => ({ "application/json": { schema } });
const idParam = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "integer", minimum: 1 },
  description: "ID numerik resource",
};
const searchParam = (desc) => ({
  name: "search",
  in: "query",
  required: false,
  schema: { type: "string" },
  description: desc,
});
const authSec = [{ bearerAuth: [] }];
const msgRes = (desc) => ({ description: desc, content: jsonContent(ref("Message")) });
const dataRes = (desc, schemaName) => ({
  description: desc,
  content: jsonContent({
    type: "object",
    properties: {
      message: { type: "string" },
      data: ref(schemaName),
    },
  }),
});

const spec = {
  openapi: "3.0.3",
  info: {
    title: "Bakery API PWS",
    version: "1.0.0",
    description:
      "REST API manajemen pesanan Bakery (Express.js, Sequelize, PostgreSQL) dengan JWT access token, refresh token, dan RBAC (ADMIN/USER). Login lewat POST /login lalu masukkan access token ke tombol Authorize.",
  },
  servers: [{ url: "/api", description: "Server aktif (localhost atau Vercel)" }],
  tags: [
    { name: "Authentication", description: "Register, login, refresh token, logout" },
    { name: "Users", description: "CRUDS pengguna (ADMIN atau pemilik akun)" },
    { name: "Kategori", description: "CRUDS kategori kue" },
    { name: "Katalog", description: "CRUDS katalog kue" },
    { name: "Biaya Tambahan", description: "CRUDS biaya tambahan pesanan" },
    { name: "Pesanan", description: "CRUDS pesanan dengan estimasi otomatis" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      Message: {
        type: "object",
        properties: { message: { type: "string", example: "Pesan respons" } },
        required: ["message"],
      },
      RegisterRequest: {
        type: "object",
        required: ["nama", "email", "password"],
        properties: {
          nama: { type: "string", example: "Naufal" },
          email: { type: "string", format: "email", example: "naufal@example.com" },
          password: { type: "string", format: "password", example: "Password123!" },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", example: "admin@bakery.com" },
          password: { type: "string", format: "password", example: "Admin123!" },
        },
      },
      RefreshRequest: {
        type: "object",
        required: ["refreshToken"],
        properties: { refreshToken: { type: "string" } },
      },
      AuthResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
          token: { type: "string" },
          refreshToken: { type: "string" },
          data: ref("User"),
        },
      },
      RefreshResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
          token: { type: "string" },
          refreshToken: { type: "string" },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          nama: { type: "string", example: "Admin Bakery" },
          email: { type: "string", format: "email", example: "admin@bakery.com" },
          role: { type: "string", enum: ["ADMIN", "USER"], example: "ADMIN" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      UserCreate: {
        type: "object",
        required: ["nama", "email", "password"],
        properties: {
          nama: { type: "string", example: "Staf Baru" },
          email: { type: "string", format: "email", example: "staf@bakery.com" },
          password: { type: "string", format: "password", example: "Password123!" },
          role: { type: "string", enum: ["ADMIN", "USER"], example: "USER" },
        },
      },
      UserUpdate: {
        type: "object",
        properties: {
          nama: { type: "string" },
          email: { type: "string", format: "email" },
          password: { type: "string", format: "password" },
          role: { type: "string", enum: ["ADMIN", "USER"] },
        },
      },
      Kategori: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          nama: { type: "string", example: "Kue Tart" },
          deskripsi: { type: "string", nullable: true, example: "Kue ulang tahun & custom" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      KategoriInput: {
        type: "object",
        required: ["nama"],
        properties: {
          nama: { type: "string", example: "Kue Tart" },
          deskripsi: { type: "string", nullable: true, example: "Kue ulang tahun & custom" },
        },
      },
      KategoriUpdate: {
        type: "object",
        properties: {
          nama: { type: "string" },
          deskripsi: { type: "string", nullable: true },
        },
      },
      Katalog: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          jenis: { type: "string", example: "Kue Tart (16cm)" },
          harga_dasar: { type: "integer", example: 150000 },
          waktu_normal: { type: "string", example: "3 Hari" },
          kategori_id: { type: "integer", example: 1 },
          kategori: ref("Kategori"),
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      KatalogInput: {
        type: "object",
        required: ["jenis", "harga_dasar", "waktu_normal", "kategori_id"],
        properties: {
          jenis: { type: "string", example: "Kue Tart (16cm)" },
          harga_dasar: { type: "integer", example: 150000 },
          waktu_normal: { type: "string", example: "3 Hari" },
          kategori_id: { type: "integer", example: 1 },
        },
      },
      KatalogUpdate: {
        type: "object",
        properties: {
          jenis: { type: "string" },
          harga_dasar: { type: "integer" },
          waktu_normal: { type: "string" },
          kategori_id: { type: "integer" },
        },
      },
      BiayaTambahan: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          parameter: { type: "string", example: "Desain Custom" },
          keterangan: { type: "string", nullable: true, example: "Bunga/karakter/tema" },
          nominal: { type: "integer", example: 25000 },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      BiayaInput: {
        type: "object",
        required: ["parameter", "nominal"],
        properties: {
          parameter: { type: "string", example: "Desain Custom" },
          keterangan: { type: "string", nullable: true, example: "Bunga/karakter/tema" },
          nominal: { type: "integer", example: 25000 },
        },
      },
      BiayaUpdate: {
        type: "object",
        properties: {
          parameter: { type: "string" },
          keterangan: { type: "string", nullable: true },
          nominal: { type: "integer" },
        },
      },
      Pesanan: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          pelanggan: { type: "string", example: "Budi Santoso" },
          kontak: { type: "string", example: "081234567890" },
          rincian: { type: "string", example: "Kue Tart 16cm tema bunga dengan topping buah" },
          deadline: { type: "string", format: "date", example: "2030-12-25" },
          estimasi: { type: "integer", example: 175000 },
          status: {
            type: "string",
            enum: ["Menunggu DP", "Proses Dapur", "Selesai", "Batal"],
            example: "Menunggu DP",
          },
          user_id: { type: "integer", example: 1 },
          katalog_id: { type: "integer", example: 1 },
          user: ref("User"),
          katalog: ref("Katalog"),
          biayaTambahan: { type: "array", items: ref("BiayaTambahan") },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      PesananCreate: {
        type: "object",
        required: ["pelanggan", "kontak", "rincian", "deadline", "katalog_id"],
        properties: {
          pelanggan: { type: "string", example: "Budi Santoso" },
          kontak: { type: "string", example: "081234567890" },
          rincian: { type: "string", example: "Kue Tart 16cm tema bunga dengan topping buah" },
          deadline: { type: "string", example: "2030-12-25" },
          katalog_id: { type: "integer", example: 1 },
          biaya_ids: { type: "array", items: { type: "integer" }, example: [2] },
          estimasiManual: { type: "integer", nullable: true, example: null },
        },
      },
      PesananUpdate: {
        type: "object",
        properties: {
          pelanggan: { type: "string" },
          kontak: { type: "string" },
          rincian: { type: "string" },
          deadline: { type: "string", example: "2030-12-28" },
          katalog_id: { type: "integer" },
          biaya_ids: { type: "array", items: { type: "integer" } },
          estimasi: { type: "integer" },
          status: { type: "string", enum: ["Menunggu DP", "Proses Dapur", "Selesai", "Batal"] },
        },
      },
    },
  },
  paths: {
    "/register": {
      post: {
        tags: ["Authentication"],
        summary: "Registrasi akun baru (role default USER)",
        security: [],
        requestBody: { required: true, content: jsonContent(ref("RegisterRequest")) },
        responses: {
          201: dataRes("Registrasi berhasil", "User"),
          400: msgRes("Validasi gagal"),
          409: msgRes("Email sudah terdaftar"),
          500: msgRes("Kesalahan server"),
        },
      },
    },
    "/login": {
      post: {
        tags: ["Authentication"],
        summary: "Login untuk mendapatkan access token & refresh token",
        security: [],
        requestBody: { required: true, content: jsonContent(ref("LoginRequest")) },
        responses: {
          200: { description: "Login berhasil", content: jsonContent(ref("AuthResponse")) },
          400: msgRes("Email atau password kosong"),
          401: msgRes("Kredensial salah"),
          500: msgRes("Kesalahan server"),
        },
      },
    },
    "/refresh": {
      post: {
        tags: ["Authentication"],
        summary: "Tukar refresh token untuk access token & refresh token baru",
        security: [],
        requestBody: { required: true, content: jsonContent(ref("RefreshRequest")) },
        responses: {
          200: { description: "Token diperbarui", content: jsonContent(ref("RefreshResponse")) },
          400: msgRes("refreshToken kosong"),
          401: msgRes("Refresh token tidak valid atau dicabut"),
          500: msgRes("Kesalahan server"),
        },
      },
    },
    "/logout": {
      post: {
        tags: ["Authentication"],
        summary: "Logout dan cabut refresh token",
        security: authSec,
        responses: {
          200: msgRes("Logout berhasil"),
          401: msgRes("Token tidak valid"),
          500: msgRes("Kesalahan server"),
        },
      },
    },
    "/users": {
      get: {
        tags: ["Users"],
        summary: "List & search semua user (ADMIN)",
        security: authSec,
        parameters: [searchParam("Cari berdasarkan nama atau email")],
        responses: {
          200: { description: "Daftar user", content: jsonContent({ type: "array", items: ref("User") }) },
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden (khusus ADMIN)"),
        },
      },
      post: {
        tags: ["Users"],
        summary: "Tambah user baru (ADMIN)",
        security: authSec,
        requestBody: { required: true, content: jsonContent(ref("UserCreate")) },
        responses: {
          201: dataRes("User ditambahkan", "User"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          409: msgRes("Email sudah terdaftar"),
        },
      },
    },
    "/users/{id}": {
      get: {
        tags: ["Users"],
        summary: "Detail user (ADMIN atau pemilik akun)",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: { description: "Detail user", content: jsonContent(ref("User")) },
          400: msgRes("ID tidak valid"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      put: {
        tags: ["Users"],
        summary: "Perbarui user (ADMIN atau pemilik akun)",
        security: authSec,
        parameters: [idParam],
        requestBody: { required: true, content: jsonContent(ref("UserUpdate")) },
        responses: {
          200: dataRes("User diperbarui", "User"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
          409: msgRes("Email duplikat"),
        },
      },
      delete: {
        tags: ["Users"],
        summary: "Hapus user (ADMIN atau pemilik akun, tanpa pesanan terkait)",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: msgRes("User dihapus"),
          400: msgRes("Masih memiliki pesanan terkait"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
    },
    "/kategori": {
      get: {
        tags: ["Kategori"],
        summary: "List & search kategori",
        security: authSec,
        parameters: [searchParam("Cari nama atau deskripsi kategori")],
        responses: {
          200: { description: "Daftar kategori", content: jsonContent({ type: "array", items: ref("Kategori") }) },
          401: msgRes("Unauthorized"),
        },
      },
      post: {
        tags: ["Kategori"],
        summary: "Tambah kategori (ADMIN)",
        security: authSec,
        requestBody: { required: true, content: jsonContent(ref("KategoriInput")) },
        responses: {
          201: dataRes("Kategori ditambahkan", "Kategori"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          409: msgRes("Kategori sudah ada"),
        },
      },
    },
    "/kategori/{id}": {
      get: {
        tags: ["Kategori"],
        summary: "Detail kategori beserta katalognya",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: { description: "Detail kategori", content: jsonContent(ref("Kategori")) },
          400: msgRes("ID tidak valid"),
          401: msgRes("Unauthorized"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      put: {
        tags: ["Kategori"],
        summary: "Perbarui kategori (ADMIN)",
        security: authSec,
        parameters: [idParam],
        requestBody: { required: true, content: jsonContent(ref("KategoriUpdate")) },
        responses: {
          200: dataRes("Kategori diperbarui", "Kategori"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      delete: {
        tags: ["Kategori"],
        summary: "Hapus kategori (ADMIN, gagal jika masih dipakai katalog)",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: msgRes("Kategori dihapus"),
          400: msgRes("Masih dipakai katalog"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
    },
    "/katalog": {
      get: {
        tags: ["Katalog"],
        summary: "List & search katalog kue",
        security: authSec,
        parameters: [
          searchParam("Cari jenis kue"),
          { name: "kategori_id", in: "query", required: false, schema: { type: "integer" } },
        ],
        responses: {
          200: { description: "Daftar katalog", content: jsonContent({ type: "array", items: ref("Katalog") }) },
          400: msgRes("Filter tidak valid"),
          401: msgRes("Unauthorized"),
        },
      },
      post: {
        tags: ["Katalog"],
        summary: "Tambah katalog (ADMIN)",
        security: authSec,
        requestBody: { required: true, content: jsonContent(ref("KatalogInput")) },
        responses: {
          201: dataRes("Katalog ditambahkan", "Katalog"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Kategori tidak ditemukan"),
          409: msgRes("Jenis kue sudah ada"),
        },
      },
    },
    "/katalog/{id}": {
      get: {
        tags: ["Katalog"],
        summary: "Detail katalog",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: { description: "Detail katalog", content: jsonContent(ref("Katalog")) },
          400: msgRes("ID tidak valid"),
          401: msgRes("Unauthorized"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      put: {
        tags: ["Katalog"],
        summary: "Perbarui katalog (ADMIN)",
        security: authSec,
        parameters: [idParam],
        requestBody: { required: true, content: jsonContent(ref("KatalogUpdate")) },
        responses: {
          200: dataRes("Katalog diperbarui", "Katalog"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      delete: {
        tags: ["Katalog"],
        summary: "Hapus katalog (ADMIN, gagal jika masih dipakai pesanan)",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: msgRes("Katalog dihapus"),
          400: msgRes("Masih dipakai pesanan"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
    },
    "/biaya-tambahan": {
      get: {
        tags: ["Biaya Tambahan"],
        summary: "List & search biaya tambahan",
        security: authSec,
        parameters: [searchParam("Cari parameter atau keterangan biaya")],
        responses: {
          200: { description: "Daftar biaya tambahan", content: jsonContent({ type: "array", items: ref("BiayaTambahan") }) },
          401: msgRes("Unauthorized"),
        },
      },
      post: {
        tags: ["Biaya Tambahan"],
        summary: "Tambah biaya tambahan (ADMIN)",
        security: authSec,
        requestBody: { required: true, content: jsonContent(ref("BiayaInput")) },
        responses: {
          201: dataRes("Biaya tambahan ditambahkan", "BiayaTambahan"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          409: msgRes("Parameter sudah ada"),
        },
      },
    },
    "/biaya-tambahan/{id}": {
      get: {
        tags: ["Biaya Tambahan"],
        summary: "Detail biaya tambahan",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: { description: "Detail biaya tambahan", content: jsonContent(ref("BiayaTambahan")) },
          400: msgRes("ID tidak valid"),
          401: msgRes("Unauthorized"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      put: {
        tags: ["Biaya Tambahan"],
        summary: "Perbarui biaya tambahan (ADMIN)",
        security: authSec,
        parameters: [idParam],
        requestBody: { required: true, content: jsonContent(ref("BiayaUpdate")) },
        responses: {
          200: dataRes("Biaya tambahan diperbarui", "BiayaTambahan"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      delete: {
        tags: ["Biaya Tambahan"],
        summary: "Hapus biaya tambahan (ADMIN, gagal jika masih dipakai pesanan)",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: msgRes("Biaya tambahan dihapus"),
          400: msgRes("Masih dipakai pesanan"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
    },
    "/pesanan": {
      get: {
        tags: ["Pesanan"],
        summary: "List & search pesanan (ADMIN semua, USER miliknya)",
        security: authSec,
        parameters: [
          searchParam("Cari pelanggan, kontak, atau rincian"),
          {
            name: "status",
            in: "query",
            required: false,
            schema: { type: "string", enum: ["Menunggu DP", "Proses Dapur", "Selesai", "Batal"] },
          },
        ],
        responses: {
          200: { description: "Daftar pesanan", content: jsonContent({ type: "array", items: ref("Pesanan") }) },
          400: msgRes("Filter tidak valid"),
          401: msgRes("Unauthorized"),
        },
      },
      post: {
        tags: ["Pesanan"],
        summary: "Buat pesanan baru (auto-hitung estimasi harga)",
        security: authSec,
        requestBody: { required: true, content: jsonContent(ref("PesananCreate")) },
        responses: {
          201: dataRes("Pesanan dibuat", "Pesanan"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          404: msgRes("Katalog atau biaya tidak ditemukan"),
        },
      },
    },
    "/pesanan/{id}": {
      get: {
        tags: ["Pesanan"],
        summary: "Detail pesanan",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: { description: "Detail pesanan", content: jsonContent(ref("Pesanan")) },
          400: msgRes("ID tidak valid"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      put: {
        tags: ["Pesanan"],
        summary: "Perbarui pesanan",
        security: authSec,
        parameters: [idParam],
        requestBody: { required: true, content: jsonContent(ref("PesananUpdate")) },
        responses: {
          200: dataRes("Pesanan diperbarui", "Pesanan"),
          400: msgRes("Validasi gagal"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
      delete: {
        tags: ["Pesanan"],
        summary: "Hapus pesanan",
        security: authSec,
        parameters: [idParam],
        responses: {
          200: msgRes("Pesanan dihapus"),
          400: msgRes("ID tidak valid"),
          401: msgRes("Unauthorized"),
          403: msgRes("Forbidden"),
          404: msgRes("Tidak ditemukan"),
        },
      },
    },
  },
};

const outPath = path.join(__dirname, "..", "docs", "openapi.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(spec, null, 2));
console.log("Generated:", outPath);