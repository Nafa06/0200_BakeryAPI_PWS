const db = require("../models");

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log("Database connected successfully");

    if (process.env.NODE_ENV === "production") {
      await db.sequelize.sync();
    } else {
      await db.sequelize.sync({ alter: true });
    }
    console.log("Database synchronized");
  } catch (err) {
    console.error("Database connection failed:", err.message);
    throw err;
  }
}

module.exports = connectDatabase;