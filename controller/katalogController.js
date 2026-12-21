const { Op } = require("sequelize");
const db = require("../models");
const { sanitizeText, parsePositiveId } = require("../utils/helpers");

const Katalog = db.Katalog;
const Kategori = db.Kategori;

async function getAll(req, res) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {};

    if (search) {
      where.jenis = { [Op.iLike]: `%${search}%` };
    }

    if (req.query.kategori_id !== undefined) {
      const kategoriId = parsePositiveId(req.query.kategori_id);
      if (!kategoriId) {
        return res.status(400).json({ message: "Filter kategori_id tidak valid." });
      }
      where.kategori_id = kategoriId;
    }

    const items = await Katalog.findAll({
      where,
      include: [{ model: Kategori, as: "kategori", attributes: ["id", "nama"] }],
      order: [["id", "ASC"]],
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
      return res.status(400).json({ message: "ID katalog tidak valid." });
    }

    const item = await Katalog.findByPk(id, {
      include: [{ model: Kategori, as: "kategori", attributes: ["id", "nama", "deskripsi"] }],
    });
    if (!item) {
      return res.status(404).json({ message: "Katalog tidak ditemukan." });
    }

    return res.status(200).json(item);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function create(req, res) {
  try {
    const { jenis, harga_dasar, waktu_normal, kategori_id } = req.body || {};

    if (typeof jenis !== "string" || !sanitizeText(jenis)) {
      return res.status(400).json({ message: "Kolom jenis wajib diisi." });
    }
    if (!Number.isInteger(Number(harga_dasar)) || Number(harga_dasar) < 0) {
      return res.status(400).json({ message: "harga_dasar harus berupa bilangan bulat >= 0." });
    }
    if (typeof waktu_normal !== "string" || !sanitizeText(waktu_normal)) {
      return res.status(400).json({ message: "Kolom waktu_normal wajib diisi." });
    }

    const kategoriId = parsePositiveId(kategori_id);
    if (!kategoriId) {
      return res.status(400).json({ message: "kategori_id tidak valid." });
    }

    const kategori = await Kategori.findByPk(kategoriId);
    if (!kategori) {
      return res.status(404).json({ message: "Kategori tidak ditemukan." });
    }

    const cleanJenis = sanitizeText(jenis);
    const existing = await Katalog.findOne({ where: { jenis: cleanJenis } });
    if (existing) {
      return res.status(409).json({ message: "Jenis kue sudah ada di katalog." });
    }

    const item = await Katalog.create({
      jenis: cleanJenis,
      harga_dasar: Number(harga_dasar),
      waktu_normal: sanitizeText(waktu_normal),
      kategori_id: kategoriId,
    });

    const result = await Katalog.findByPk(item.id, {
      include: [{ model: Kategori, as: "kategori", attributes: ["id", "nama"] }],
    });

    return res.status(201).json({
      message: "Katalog berhasil ditambahkan.",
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
      return res.status(400).json({ message: "ID katalog tidak valid." });
    }

    const item = await Katalog.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: "Katalog tidak ditemukan." });
    }

    const { jenis, harga_dasar, waktu_normal, kategori_id } = req.body || {};
    const updates = {};

    if (jenis !== undefined) {
      const cleanJenis = sanitizeText(jenis);
      if (!cleanJenis) {
        return res.status(400).json({ message: "jenis tidak boleh kosong." });
      }
      if (cleanJenis !== item.jenis) {
        const dup = await Katalog.findOne({ where: { jenis: cleanJenis } });
        if (dup) {
          return res.status(409).json({ message: "Jenis kue sudah ada." });
        }
      }
      updates.jenis = cleanJenis;
    }

    if (harga_dasar !== undefined) {
      if (!Number.isInteger(Number(harga_dasar)) || Number(harga_dasar) < 0) {
        return res.status(400).json({ message: "harga_dasar harus berupa bilangan bulat >= 0." });
      }
      updates.harga_dasar = Number(harga_dasar);
    }

    if (waktu_normal !== undefined) {
      const cleanWaktu = sanitizeText(waktu_normal);
      if (!cleanWaktu) {
        return res.status(400).json({ message: "waktu_normal tidak boleh kosong." });
      }
      updates.waktu_normal = cleanWaktu;
    }

    if (kategori_id !== undefined) {
      const kategoriId = parsePositiveId(kategori_id);
      if (!kategoriId) {
        return res.status(400).json({ message: "kategori_id tidak valid." });
      }
      const kategori = await Kategori.findByPk(kategoriId);
      if (!kategori) {
        return res.status(404).json({ message: "Kategori tidak ditemukan." });
      }
      updates.kategori_id = kategoriId;
    }

    await item.update(updates);
    const result = await Katalog.findByPk(id, {
      include: [{ model: Kategori, as: "kategori", attributes: ["id", "nama"] }],
    });

    return res.status(200).json({
      message: "Katalog berhasil diperbarui.",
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
      return res.status(400).json({ message: "ID katalog tidak valid." });
    }

    const item = await Katalog.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: "Katalog tidak ditemukan." });
    }

    const totalPesanan = await item.countPesanan();
    if (totalPesanan > 0) {
      return res.status(400).json({
        message: "Katalog masih digunakan oleh pesanan dan tidak dapat dihapus.",
      });
    }

    await item.destroy();
    return res.status(200).json({ message: "Katalog berhasil dihapus." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { getAll, getById, create, update, remove };