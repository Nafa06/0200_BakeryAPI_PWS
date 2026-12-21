const { Op } = require("sequelize");
const db = require("../models");
const { sanitizeText, parsePositiveId } = require("../utils/helpers");

const BiayaTambahan = db.BiayaTambahan;

async function getAll(req, res) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = search
      ? {
          [Op.or]: [
            { parameter: { [Op.iLike]: `%${search}%` } },
            { keterangan: { [Op.iLike]: `%${search}%` } },
          ],
        }
      : {};

    const items = await BiayaTambahan.findAll({ where, order: [["id", "ASC"]] });
    return res.status(200).json(items);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function getById(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID biaya tambahan tidak valid." });
    }

    const item = await BiayaTambahan.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: "Biaya tambahan tidak ditemukan." });
    }

    return res.status(200).json(item);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function create(req, res) {
  try {
    const { parameter, keterangan, nominal } = req.body || {};

    if (typeof parameter !== "string" || !sanitizeText(parameter)) {
      return res.status(400).json({ message: "parameter wajib diisi." });
    }
    if (!Number.isInteger(Number(nominal)) || Number(nominal) < 0) {
      return res.status(400).json({ message: "nominal harus berupa bilangan bulat >= 0." });
    }

    const cleanParam = sanitizeText(parameter);
    const existing = await BiayaTambahan.findOne({ where: { parameter: cleanParam } });
    if (existing) {
      return res.status(409).json({ message: "Biaya tambahan sudah ada." });
    }

    const item = await BiayaTambahan.create({
      parameter: cleanParam,
      keterangan: keterangan !== undefined && keterangan !== null ? sanitizeText(keterangan) : null,
      nominal: Number(nominal),
    });

    return res.status(201).json({
      message: "Biaya tambahan berhasil ditambahkan.",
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
      return res.status(400).json({ message: "ID biaya tambahan tidak valid." });
    }

    const item = await BiayaTambahan.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: "Biaya tambahan tidak ditemukan." });
    }

    const { parameter, keterangan, nominal } = req.body || {};
    const updates = {};

    if (parameter !== undefined) {
      const cleanParam = sanitizeText(parameter);
      if (!cleanParam) {
        return res.status(400).json({ message: "parameter tidak boleh kosong." });
      }
      if (cleanParam !== item.parameter) {
        const dup = await BiayaTambahan.findOne({ where: { parameter: cleanParam } });
        if (dup) {
          return res.status(409).json({ message: "Nama parameter sudah digunakan." });
        }
      }
      updates.parameter = cleanParam;
    }

    if (keterangan !== undefined) {
      updates.keterangan = keterangan === null ? null : sanitizeText(keterangan);
    }

    if (nominal !== undefined) {
      if (!Number.isInteger(Number(nominal)) || Number(nominal) < 0) {
        return res.status(400).json({ message: "nominal harus berupa bilangan bulat >= 0." });
      }
      updates.nominal = Number(nominal);
    }

    await item.update(updates);
    return res.status(200).json({
      message: "Biaya tambahan berhasil diperbarui.",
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
      return res.status(400).json({ message: "ID biaya tambahan tidak valid." });
    }

    const item = await BiayaTambahan.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: "Biaya tambahan tidak ditemukan." });
    }

    const totalPesanan = await item.countPesanan();
    if (totalPesanan > 0) {
      return res.status(400).json({
        message: "Biaya tambahan masih digunakan oleh pesanan. Lepaskan relasi terlebih dahulu.",
      });
    }

    await item.destroy();
    return res.status(200).json({ message: "Biaya tambahan berhasil dihapus." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { getAll, getById, create, update, remove };