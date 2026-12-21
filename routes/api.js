const express = require("express");
const router = express.Router();

const authController = require("../controller/authController");
const userController = require("../controller/userController");
const kategoriController = require("../controller/kategoriController");
const katalogController = require("../controller/katalogController");
const biayaController = require("../controller/biayaController");
const pesananController = require("../controller/pesananController");
const { authMiddleware, authorizeRoles } = require("../middleware/authMiddleware");

// Authentication
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/refresh", authController.refresh);
router.post("/logout", authMiddleware, authController.logout);

// Users (CRUDS)
router.get("/users", authMiddleware, authorizeRoles("ADMIN"), userController.getAll);
router.get("/users/:id", authMiddleware, userController.getById);
router.post("/users", authMiddleware, authorizeRoles("ADMIN"), userController.create);
router.put("/users/:id", authMiddleware, userController.update);
router.delete("/users/:id", authMiddleware, userController.remove);

// Kategori (CRUDS)
router.get("/kategori", authMiddleware, kategoriController.getAll);
router.get("/kategori/:id", authMiddleware, kategoriController.getById);
router.post("/kategori", authMiddleware, authorizeRoles("ADMIN"), kategoriController.create);
router.put("/kategori/:id", authMiddleware, authorizeRoles("ADMIN"), kategoriController.update);
router.delete("/kategori/:id", authMiddleware, authorizeRoles("ADMIN"), kategoriController.remove);

// Katalog (CRUDS)
router.get("/katalog", authMiddleware, katalogController.getAll);
router.get("/katalog/:id", authMiddleware, katalogController.getById);
router.post("/katalog", authMiddleware, authorizeRoles("ADMIN"), katalogController.create);
router.put("/katalog/:id", authMiddleware, authorizeRoles("ADMIN"), katalogController.update);
router.delete("/katalog/:id", authMiddleware, authorizeRoles("ADMIN"), katalogController.remove);

// Biaya Tambahan (CRUDS)
router.get("/biaya-tambahan", authMiddleware, biayaController.getAll);
router.get("/biaya-tambahan/:id", authMiddleware, biayaController.getById);
router.post("/biaya-tambahan", authMiddleware, authorizeRoles("ADMIN"), biayaController.create);
router.put("/biaya-tambahan/:id", authMiddleware, authorizeRoles("ADMIN"), biayaController.update);
router.delete("/biaya-tambahan/:id", authMiddleware, authorizeRoles("ADMIN"), biayaController.remove);

// Pesanan (CRUDS)
router.get("/pesanan", authMiddleware, pesananController.getAll);
router.get("/pesanan/:id", authMiddleware, pesananController.getById);
router.post("/pesanan", authMiddleware, pesananController.create);
router.put("/pesanan/:id", authMiddleware, pesananController.update);
router.delete("/pesanan/:id", authMiddleware, pesananController.remove);

module.exports = router;