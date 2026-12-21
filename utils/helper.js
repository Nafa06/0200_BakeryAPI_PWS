const crypto = require("crypto");

function sanitizeText(value) {
  return String(value)
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

function parsePositiveId(value) {
  if (!/^\d+$/.test(String(value))) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function parseDateStrict(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  let y;
  let m;
  let d;

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
    [d, m, y] = trimmed.split("/").map(Number);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    [y, m, d] = trimmed.split("-").map(Number);
  } else {
    return null;
  }

  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }

  return {
    date: dt,
    iso: `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
  };
}

function getDaysFromTodayWib(utcDate) {
  const todayStr = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const [ty, tm, td] = todayStr.split("-").map(Number);
  const todayMs = Date.UTC(ty, tm - 1, td);
  return Math.round((utcDate.getTime() - todayMs) / (1000 * 60 * 60 * 24));
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function formatSafeUser(user) {
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

module.exports = {
  sanitizeText,
  parsePositiveId,
  isValidEmail,
  parseDateStrict,
  getDaysFromTodayWib,
  hashToken,
  formatSafeUser,
};