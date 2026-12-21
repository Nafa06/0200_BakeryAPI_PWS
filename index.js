require("dotenv").config();
const express = require("express");
const connectDatabase = require("./config/db");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger UI dan OpenAPI JSON dapat diakses tanpa login dan tanpa koneksi database.
app.use(require("./docs/swagger"));

app.get("/", (req, res) => {
  res.redirect("/api-docs");
});

let databaseReady = false;
let databasePromise = null;

app.use(async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }
    return next();
  } catch (error) {
    console.error("Database initialization failed:", error.message);
    databasePromise = null;
    return res.status(500).json({ message: "Database initialization failed." });
  }
});

app.use("/api", require("./routes/api"));

app.use((req, res) => {
  return res.status(404).json({ message: "Endpoint tidak ditemukan." });
});

if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Swagger UI: http://localhost:${port}/api-docs`);
  });
}

module.exports = app;