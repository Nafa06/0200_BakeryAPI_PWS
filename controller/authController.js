const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../models");
const { sanitizeText, isValidEmail, hashToken, formatSafeUser } = require("../utils/helpers");

const User = db.User;

function signTokens(user) {
  const payload = {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || "1h",
  });

  const refreshToken = jwt.sign({ id: user.id, type: "refresh" }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d",
  });

  return { token, refreshToken };
}

async function register(req, res) {
  try {
    const { nama, email, password } = req.body || {};

    if (!nama || !email || !password) {
      return res.status(400).json({ message: "Nama, email, dan password wajib diisi." });
    }

    const cleanNama = sanitizeText(nama);
    const cleanEmail = String(email).trim().toLowerCase();

    if (cleanNama.length < 2) {
      return res.status(400).json({ message: "Nama minimal 2 karakter." });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: "Format email tidak valid." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter." });
    }

    const existing = await User.findOne({ where: { email: cleanEmail } });
    if (existing) {
      return res.status(409).json({ message: "Email sudah terdaftar." });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    // Selalu default USER saat registrasi publik (mencegah privilege escalation).
    const user = await User.create({
      nama: cleanNama,
      email: cleanEmail,
      password: hashedPassword,
      role: "USER",
    });

    return res.status(201).json({
      message: "Registrasi berhasil.",
      data: formatSafeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: "Email dan password wajib diisi." });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ where: { email: cleanEmail } });
    if (!user) {
      return res.status(401).json({ message: "Email atau password salah." });
    }

    const validPassword = await bcrypt.compare(String(password), user.password);
    if (!validPassword) {
      return res.status(401).json({ message: "Email atau password salah." });
    }

    const { token, refreshToken } = signTokens(user);
    await user.update({ refresh_token: hashToken(refreshToken) });

    return res.status(200).json({
      message: "Login berhasil.",
      token,
      refreshToken,
      data: formatSafeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function refresh(req, res) {
  try {
    const { refreshToken } = req.body || {};

    if (!refreshToken || typeof refreshToken !== "string") {
      return res.status(400).json({ message: "refreshToken wajib diisi." });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      return res.status(401).json({ message: "Refresh token tidak valid atau kedaluwarsa." });
    }

    if (decoded.type !== "refresh") {
      return res.status(401).json({ message: "Tipe token tidak valid." });
    }

    const user = await User.findByPk(decoded.id);
    if (!user || !user.refresh_token || user.refresh_token !== hashToken(refreshToken)) {
      return res.status(401).json({ message: "Refresh token sudah dicabut atau tidak cocok." });
    }

    const nextTokens = signTokens(user);
    await user.update({ refresh_token: hashToken(nextTokens.refreshToken) });

    return res.status(200).json({
      message: "Token berhasil diperbarui.",
      token: nextTokens.token,
      refreshToken: nextTokens.refreshToken,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

async function logout(req, res) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan." });
    }

    await user.update({ refresh_token: null });
    return res.status(200).json({ message: "Logout berhasil. Refresh token dicabut." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { register, login, refresh, logout };