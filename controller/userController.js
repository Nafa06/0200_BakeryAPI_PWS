const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const db = require("../models");
const { sanitizeText, parsePositiveId, isValidEmail, formatSafeUser } = require("../utils/helpers");

const User = db.User;
const SAFE_ATTRS = ["id", "nama", "email", "role", "createdAt", "updatedAt"];
const VALID_ROLES = ["ADMIN", "USER"];

async function getAll(req, res) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = search
      ? {
          [Op.or]: [
            { nama: { [Op.iLike]: `%${search}%` } },
            { email: { [Op.iLike]: `%${search}%` } },
          ],
        }
      : {};

    const users = await User.findAll({
      where,
      attributes: SAFE_ATTRS,
      order: [["id", "ASC"]],
    });

    return res.status(200).json(users);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function getById(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID user tidak valid." });
    }

    if (req.user.role !== "ADMIN" && req.user.id !== id) {
      return res.status(403).json({ message: "Akses ditolak." });
    }

    const user = await User.findByPk(id, { attributes: SAFE_ATTRS });
    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan." });
    }

    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function create(req, res) {
  try {
    const { nama, email, password, role } = req.body || {};

    if (!nama || !email || !password) {
      return res.status(400).json({ message: "Nama, email, dan password wajib diisi." });
    }

    const cleanNama = sanitizeText(nama);
    const cleanEmail = String(email).trim().toLowerCase();
    const targetRole = role ? String(role).toUpperCase() : "USER";

    if (cleanNama.length < 2) {
      return res.status(400).json({ message: "Nama minimal 2 karakter." });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: "Format email tidak valid." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter." });
    }
    if (!VALID_ROLES.includes(targetRole)) {
      return res.status(400).json({ message: "Role harus ADMIN atau USER." });
    }

    const existing = await User.findOne({ where: { email: cleanEmail } });
    if (existing) {
      return res.status(409).json({ message: "Email sudah terdaftar." });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      nama: cleanNama,
      email: cleanEmail,
      password: hashedPassword,
      role: targetRole,
    });

    return res.status(201).json({
      message: "User berhasil ditambahkan.",
      data: formatSafeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function update(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID user tidak valid." });
    }

    if (req.user.role !== "ADMIN" && req.user.id !== id) {
      return res.status(403).json({ message: "Akses ditolak." });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan." });
    }

    const { nama, email, password, role } = req.body || {};
    const updates = {};

    if (nama !== undefined) {
      const cleanNama = sanitizeText(nama);
      if (cleanNama.length < 2) {
        return res.status(400).json({ message: "Nama minimal 2 karakter." });
      }
      updates.nama = cleanNama;
    }

    if (email !== undefined) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ message: "Format email tidak valid." });
      }
      if (cleanEmail !== user.email) {
        const dup = await User.findOne({ where: { email: cleanEmail } });
        if (dup) {
          return res.status(409).json({ message: "Email sudah digunakan user lain." });
        }
      }
      updates.email = cleanEmail;
    }

    if (password !== undefined) {
      if (String(password).length < 6) {
        return res.status(400).json({ message: "Password minimal 6 karakter." });
      }
      updates.password = await bcrypt.hash(String(password), 10);
    }

    if (role !== undefined) {
      if (req.user.role !== "ADMIN") {
        return res.status(403).json({ message: "Hanya ADMIN yang dapat mengubah role." });
      }
      const targetRole = String(role).toUpperCase();
      if (!VALID_ROLES.includes(targetRole)) {
        return res.status(400).json({ message: "Role harus ADMIN atau USER." });
      }
      updates.role = targetRole;
    }

    await user.update(updates);
    return res.status(200).json({
      message: "User berhasil diperbarui.",
      data: formatSafeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function remove(req, res) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "ID user tidak valid." });
    }

    if (req.user.role !== "ADMIN" && req.user.id !== id) {
      return res.status(403).json({ message: "Akses ditolak." });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan." });
    }

    const totalPesanan = await user.countPesanan();
    if (totalPesanan > 0) {
      return res.status(400).json({
        message: "User masih memiliki pesanan terkait dan tidak dapat dihapus.",
      });
    }

    await user.destroy();
    return res.status(200).json({ message: "User berhasil dihapus." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { getAll, getById, create, update, remove };