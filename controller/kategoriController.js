const { Op } = require("sequelize");
const db = require("../models");
const { sanitizeText, parsePositiveId } = require("../utils/helpers");

const Kategori = db.Kategori;
const Katalog = db.Katalog;

async function getAll(req, res) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = search
      ? {
          [Op.or]: [
            { nama: { [Op.iLike]: `%${search}%` } },
            { deskripsi: { [Op.iLike]: `%${search}%` } },
          ],
        }
      : {};

    const items = await Kategori.findAll({ where, order: [["id", "ASC"]] });
    return res.status(200).json(items);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function getById(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID kategori tidak valid." });
    }

    const item = await Kategori.findByPk(id, {
      include: [{ model: Katalog, as: "katalog" }],
    });
    if (!item) {
      return res.status(404).json({ message: "Kategori tidak ditemukan." });
    }

    return res.status(200).json(item);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function create(req, res) {
  try {
    const { nama, deskripsi } = req.body || {};
    if (typeof nama !== "string" || !sanitizeText(nama)) {
      return res.status(400).json({ message: "Nama kategori wajib diisi." });
    }

    const cleanNama = sanitizeText(nama);
    const existing = await Kategori.findOne({ where: { nama: cleanNama } });
    if (existing) {
      return res.status(409).json({ message: "Kategori sudah ada." });
    }

    const item = await Kategori.create({
      nama: cleanNama,
      deskripsi: deskripsi !== undefined && deskripsi !== null ? sanitizeText(deskripsi) : null,
    });

    return res.status(201).json({
      message: "Kategori berhasil ditambahkan.",
      data: item,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function update(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID kategori tidak valid." });
    }

    const item = await Kategori.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: "Kategori tidak ditemukan." });
    }

    const { nama, deskripsi } = req.body || {};
    const updates = {};

    if (nama !== undefined) {
      const cleanNama = sanitizeText(nama);
      if (!cleanNama) {
        return res.status(400).json({ message: "Nama kategori tidak boleh kosong." });
      }
      if (cleanNama !== item.nama) {
        const dup = await Kategori.findOne({ where: { nama: cleanNama } });
        if (dup) {
          return res.status(409).json({ message: "Nama kategori sudah digunakan." });
        }
      }
      updates.nama = cleanNama;
    }

    if (deskripsi !== undefined) {
      updates.deskripsi = deskripsi === null ? null : sanitizeText(deskripsi);
    }

    await item.update(updates);
    return res.status(200).json({
      message: "Kategori berhasil diperbarui.",
      data: item,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function remove(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID kategori tidak valid." });
    }

    const item = await Kategori.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: "Kategori tidak ditemukan." });
    }

    const totalKatalog = await item.countKatalog();
    if (totalKatalog > 0) {
      return res.status(400).json({
        message: "Kategori masih digunakan oleh katalog dan tidak dapat dihapus.",
      });
    }

    await item.destroy();
    return res.status(200).json({ message: "Kategori berhasil dihapus." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { getAll, getById, create, update, remove };