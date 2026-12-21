require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("../models");
const connectDatabase = require("../config/db");

async function seed() {
  await connectDatabase();

  const adminPass = await bcrypt.hash("Admin123!", 10);
  await db.User.findOrCreate({
    where: { email: "admin@bakery.com" },
    defaults: { nama: "Admin Bakery", password: adminPass, role: "ADMIN" },
  });

  const userPass = await bcrypt.hash("User123!", 10);
  await db.User.findOrCreate({
    where: { email: "user@bakery.com" },
    defaults: { nama: "Pelanggan Demo", password: userPass, role: "USER" },
  });

  const [katTart] = await db.Kategori.findOrCreate({
    where: { nama: "Kue Tart" },
    defaults: { deskripsi: "Kue ulang tahun & custom cake" },
  });
  const [katBrownies] = await db.Kategori.findOrCreate({
    where: { nama: "Brownies" },
    defaults: { deskripsi: "Brownies panggang & fudge" },
  });

  await db.Katalog.findOrCreate({
    where: { jenis: "Kue Tart (16cm)" },
    defaults: { harga_dasar: 150000, waktu_normal: "3 Hari", kategori_id: katTart.id },
  });
  await db.Katalog.findOrCreate({
    where: { jenis: "Kue Tart (20cm)" },
    defaults: { harga_dasar: 200000, waktu_normal: "3 Hari", kategori_id: katTart.id },
  });
  await db.Katalog.findOrCreate({
    where: { jenis: "Brownies Panggang" },
    defaults: { harga_dasar: 60000, waktu_normal: "2 Hari", kategori_id: katBrownies.id },
  });

  await db.BiayaTambahan.findOrCreate({
    where: { parameter: "Rush Order (< 2 Hari)" },
    defaults: { keterangan: "Pengerjaan kilat", nominal: 50000 },
  });
  await db.BiayaTambahan.findOrCreate({
    where: { parameter: "Desain Custom" },
    defaults: { keterangan: "Bunga/karakter/tema", nominal: 25000 },
  });

  console.log("Seed selesai!");
  console.log("ADMIN: admin@bakery.com / Admin123!");
  console.log("USER : user@bakery.com / User123!");
  await db.sequelize.close();
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});