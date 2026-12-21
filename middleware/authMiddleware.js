const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        message: "Authorization token tidak ditemukan.",
      });
    }

    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
      return res.status(401).json({
        message: "Format token tidak valid.",
      });
    }

    const decoded = jwt.verify(parts[1], process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({
      message: "Token tidak valid atau telah kedaluwarsa.",
    });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Akses ditolak. Role tidak memiliki izin untuk endpoint ini.",
      });
    }
    return next();
  };
}

module.exports = {
  authMiddleware,
  authorizeRoles,
};