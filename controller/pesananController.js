const { Op } = require("sequelize");
const db = require("../models");
const {
  sanitizeText,
  parsePositiveId,
  parseDateStrict,
  getDaysFromTodayWib,
} = require("../utils/helpers");

const Pesanan = db.Pesanan;
const User = db.User;
const Katalog = db.Katalog;
const Kategori = db.Kategori;
const BiayaTambahan = db.BiayaTambahan;

const MAX_ESTIMASI = 100000000;
const STATUS_VALID = ["Menunggu DP", "Proses Dapur", "Selesai", "Batal"];
const RUSH_FEE = 50000;
const REGEX_NAMA = /^[a-zA-Z\s'.]{2,50}$/;
const REGEX_KONTAK = /^\+?[0-9]{8,15}$/;

const PESANAN_INCLUDE = [
  { model: User, as: "user", attributes: ["id", "nama", "email", "role"] },
  {
    model: Katalog,
    as: "katalog",
    attributes: ["id", "jenis", "harga_dasar", "waktu_normal", "kategori_id"],
    include: [{ model: Kategori, as: "kategori", attributes: ["id", "nama"] }],
  },
  {
    model: BiayaTambahan,
    as: "biayaTambahan",
    attributes: ["id", "parameter", "keterangan", "nominal"],
    through: { attributes: [] },
  },
];

function hitungEstimasiOtomatis(katalog, biayaList, deadlineUtcDate) {
  let total = Number(katalog.harga_dasar);
  let sudahAdaRush = false;

  for (const b of biayaList) {
    total += Number(b.nominal);
    if (String(b.parameter).toLowerCase().includes("rush")) {
      sudahAdaRush = true;
    }
  }

  const selisihHari = getDaysFromTodayWib(deadlineUtcDate);
  if (selisihHari <= 2 && !sudahAdaRush) {
    total += RUSH_FEE;
  }

  return Math.min(total, MAX_ESTIMASI);
}

async function resolveBiayaIds(biayaIds) {
  if (!Array.isArray(biayaIds)) {
    return { errorStatus: 400, errorMessage: "biaya_ids harus berupa array angka." };
  }
  const uniqueIds = [...new Set(biayaIds.map(parsePositiveId))];
  if (uniqueIds.some((id) => !id)) {
    return { errorStatus: 400, errorMessage: "Semua elemen biaya_ids harus berupa ID positif." };
  }
  if (uniqueIds.length === 0) {
    return { items: [] };
  }

  const items = await BiayaTambahan.findAll({ where: { id: uniqueIds } });
  if (items.length !== uniqueIds.length) {
    return { errorStatus: 404, errorMessage: "Sebagian biaya_tambahan tidak ditemukan." };
  }
  return { items };
}

async function getAll(req, res) {
  try {
    const where = {};
    if (req.user.role !== "ADMIN") {
      where.user_id = req.user.id;
    }

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) {
      where[Op.or] = [
        { pelanggan: { [Op.iLike]: `%${search}%` } },
        { kontak: { [Op.iLike]: `%${search}%` } },
        { rincian: { [Op.iLike]: `%${search}%` } },
      ];
    }

    if (req.query.status !== undefined) {
      const status = String(req.query.status).trim();
      if (!STATUS_VALID.includes(status)) {
        return res.status(400).json({ message: "Filter status tidak valid." });
      }
      where.status = status;
    }

    const items = await Pesanan.findAll({
      where,
      include: PESANAN_INCLUDE,
      order: [["id", "DESC"]],
    });

    return res.status(200).json(items);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function getById(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID pesanan tidak valid." });
    }

    const item = await Pesanan.findByPk(id, { include: PESANAN_INCLUDE });
    if (!item) {
      return res.status(404).json({ message: "Pesanan tidak ditemukan." });
    }

    if (req.user.role !== "ADMIN" && item.user_id !== req.user.id) {
      return res.status(403).json({ message: "Akses ditolak." });
    }

    return res.status(200).json(item);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function create(req, res) {
  try {
    const {
      pelanggan,
      kontak,
      rincian,
      deadline,
      katalog_id,
      biaya_ids,
      estimasiManual,
    } = req.body || {};

    if (
      typeof pelanggan !== "string" ||
      typeof kontak !== "string" ||
      typeof rincian !== "string" ||
      typeof deadline !== "string"
    ) {
      return res.status(400).json({
        message: "pelanggan, kontak, rincian, dan deadline wajib berupa teks valid.",
      });
    }

    const cleanPelanggan = sanitizeText(pelanggan);
    const cleanKontak = kontak.trim();
    const cleanRincian = sanitizeText(rincian);
    const parsedDeadline = parseDateStrict(deadline);

    if (!REGEX_NAMA.test(cleanPelanggan)) {
      return res.status(400).json({
        message: "Nama pelanggan hanya boleh berisi huruf/spasi/titik/apostrof (2-50 karakter).",
      });
    }
    if (!REGEX_KONTAK.test(cleanKontak)) {
      return res.status(400).json({
        message: "Nomor kontak WA tidak valid (8-15 digit).",
      });
    }
    if (!cleanRincian || cleanRincian.length > 300) {
      return res.status(400).json({ message: "Rincian wajib diisi (maksimal 300 karakter)." });
    }
    if (!parsedDeadline) {
      return res.status(400).json({
        message: "Format deadline tidak valid. Gunakan YYYY-MM-DD atau DD/MM/YYYY.",
      });
    }

    const katalogId = parsePositiveId(katalog_id);
    if (!katalogId) {
      return res.status(400).json({ message: "katalog_id tidak valid." });
    }
    const katalog = await Katalog.findByPk(katalogId);
    if (!katalog) {
      return res.status(404).json({ message: "Katalog tidak ditemukan." });
    }

    let biayaList = [];
    if (biaya_ids !== undefined) {
      const resolved = await resolveBiayaIds(biaya_ids);
      if (resolved.errorStatus) {
        return res.status(resolved.errorStatus).json({ message: resolved.errorMessage });
      }
      biayaList = resolved.items;
    }

    let estimasi;
    const hasManual =
      estimasiManual !== undefined &&
      estimasiManual !== null &&
      String(estimasiManual).trim() !== "";

    if (hasManual) {
      const angka = Number(estimasiManual);
      if (!Number.isInteger(angka) || angka < 0 || angka > MAX_ESTIMASI) {
        return res.status(400).json({
          message: `estimasiManual harus bilangan bulat 0 - ${MAX_ESTIMASI}.`,
        });
      }
      estimasi = angka;
    } else {
      estimasi = hitungEstimasiOtomatis(katalog, biayaList, parsedDeadline.date);
    }

    const pesanan = await Pesanan.create({
      pelanggan: cleanPelanggan,
      kontak: cleanKontak,
      rincian: cleanRincian,
      deadline: parsedDeadline.iso,
      estimasi,
      status: "Menunggu DP",
      user_id: req.user.id,
      katalog_id: katalogId,
    });

    if (biayaList.length > 0) {
      await pesanan.setBiayaTambahan(biayaList);
    }

    const result = await Pesanan.findByPk(pesanan.id, { include: PESANAN_INCLUDE });
    return res.status(201).json({
      message: "Pesanan berhasil ditambahkan.",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function update(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID pesanan tidak valid." });
    }

    const pesanan = await Pesanan.findByPk(id, {
      include: [{ model: BiayaTambahan, as: "biayaTambahan" }],
    });
    if (!pesanan) {
      return res.status(404).json({ message: "Pesanan tidak ditemukan." });
    }

    if (req.user.role !== "ADMIN" && pesanan.user_id !== req.user.id) {
      return res.status(403).json({ message: "Akses ditolak." });
    }

    const {
      pelanggan,
      kontak,
      rincian,
      deadline,
      katalog_id,
      biaya_ids,
      estimasi,
      status,
    } = req.body || {};

    const updates = {};
    let shouldRecalculate = false;
    let activeKatalog = await Katalog.findByPk(pesanan.katalog_id);
    let activeBiaya = pesanan.biayaTambahan || [];
    let activeDeadline = parseDateStrict(pesanan.deadline);

    if (pelanggan !== undefined) {
      const cleanPelanggan = sanitizeText(pelanggan);
      if (!REGEX_NAMA.test(cleanPelanggan)) {
        return res.status(400).json({ message: "Nama pelanggan tidak valid (2-50 karakter)." });
      }
      updates.pelanggan = cleanPelanggan;
    }

    if (kontak !== undefined) {
      const cleanKontak = String(kontak).trim();
      if (!REGEX_KONTAK.test(cleanKontak)) {
        return res.status(400).json({ message: "Nomor kontak WA tidak valid (8-15 digit)." });
      }
      updates.kontak = cleanKontak;
    }

    if (rincian !== undefined) {
      const cleanRincian = sanitizeText(rincian);
      if (!cleanRincian || cleanRincian.length > 300) {
        return res.status(400).json({ message: "Rincian tidak boleh kosong (maks 300 karakter)." });
      }
      updates.rincian = cleanRincian;
    }

    if (deadline !== undefined) {
      const parsed = parseDateStrict(deadline);
      if (!parsed) {
        return res.status(400).json({
          message: "Format deadline tidak valid. Gunakan YYYY-MM-DD atau DD/MM/YYYY.",
        });
      }
      updates.deadline = parsed.iso;
      activeDeadline = parsed;
      shouldRecalculate = true;
    }

    if (katalog_id !== undefined) {
      const katalogId = parsePositiveId(katalog_id);
      if (!katalogId) {
        return res.status(400).json({ message: "katalog_id tidak valid." });
      }
      const nextKatalog = await Katalog.findByPk(katalogId);
      if (!nextKatalog) {
        return res.status(404).json({ message: "Katalog tidak ditemukan." });
      }
      updates.katalog_id = katalogId;
      activeKatalog = nextKatalog;
      shouldRecalculate = true;
    }

    let resolvedBiaya = null;
    if (biaya_ids !== undefined) {
      const resolved = await resolveBiayaIds(biaya_ids);
      if (resolved.errorStatus) {
        return res.status(resolved.errorStatus).json({ message: resolved.errorMessage });
      }
      resolvedBiaya = resolved.items;
      activeBiaya = resolvedBiaya;
      shouldRecalculate = true;
    }

    if (status !== undefined) {
      if (!STATUS_VALID.includes(status)) {
        return res.status(400).json({ message: "Status pesanan tidak valid." });
      }
      updates.status = status;
    }

    if (estimasi !== undefined && estimasi !== null && String(estimasi).trim() !== "") {
      const angka = Number(estimasi);
      if (!Number.isInteger(angka) || angka < 0 || angka > MAX_ESTIMASI) {
        return res.status(400).json({ message: "Estimasi harga tidak valid." });
      }
      updates.estimasi = angka;
    } else if (shouldRecalculate && activeKatalog && activeDeadline) {
      updates.estimasi = hitungEstimasiOtomatis(activeKatalog, activeBiaya, activeDeadline.date);
    }

    await pesanan.update(updates);
    if (resolvedBiaya !== null) {
      await pesanan.setBiayaTambahan(resolvedBiaya);
    }

    const result = await Pesanan.findByPk(id, { include: PESANAN_INCLUDE });
    return res.status(200).json({
      message: "Pesanan berhasil diperbarui.",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function remove(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID pesanan tidak valid." });
    }

    const pesanan = await Pesanan.findByPk(id);
    if (!pesanan) {
      return res.status(404).json({ message: "Pesanan tidak ditemukan." });
    }

    if (req.user.role !== "ADMIN" && pesanan.user_id !== req.user.id) {
      return res.status(403).json({ message: "Akses ditolak." });
    }

    await pesanan.destroy();
    return res.status(200).json({ message: "Pesanan berhasil dihapus." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { getAll, getById, create, update, remove };