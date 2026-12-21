const assert = require("node:assert/strict");
const test = require("node:test");

process.env.NODE_ENV = "development";
process.env.DB_DIALECT = "postgres";
process.env.DB_USER = "postgres";
process.env.DB_DATABASE = "test";
process.env.JWT_SECRET = "test-only-access-secret";
process.env.JWT_REFRESH_SECRET = "test-only-refresh-secret";
process.env.JWT_EXPIRES = "1h";
process.env.JWT_REFRESH_EXPIRES = "7d";

let databaseCalls = 0;
const dbPath = require.resolve("../config/db");
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: async () => {
    databaseCalls++;
  },
};

const app = require("../index");
const apiRouter = require("../routes/api");

test("Swagger, OpenAPI, JWT, RBAC route sync, dan validasi dasar", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const base = `http://127.0.0.1:${server.address().port}`;

    const docs = await fetch(`${base}/api-docs`);
    assert.equal(docs.status, 200);
    assert.match(await docs.text(), /SwaggerUIBundle/);

    const response = await fetch(`${base}/openapi.json`);
    assert.equal(response.status, 200);
    const spec = await response.json();
    assert.equal(spec.openapi, "3.0.3");
    assert.equal(spec.servers[0].url, "/api");
    assert.equal(databaseCalls, 0);

    const actual = apiRouter.stack
      .filter((l) => l.route)
      .flatMap((l) =>
        Object.keys(l.route.methods).map(
          (m) => `${m} ${l.route.path.replace(/:(\w+)/g, "{$1}")}`
        )
      );
    const documented = Object.entries(spec.paths).flatMap(([p, ops]) =>
      Object.keys(ops).map((m) => `${m} ${p}`)
    );
    assert.deepEqual(documented.sort(), actual.sort());
    assert.equal(documented.length, 29);

    for (const [routePath, ops] of Object.entries(spec.paths)) {
      for (const op of Object.values(ops)) {
        const isPublic = ["/login", "/register", "/refresh"].includes(routePath);
        assert.deepEqual(op.security, isPublic ? [] : [{ bearerAuth: [] }]);
      }
    }

    const verifyRefs = (v) => {
      if (!v || typeof v !== "object") return;
      if (v.$ref) assert.ok(spec.components.schemas[v.$ref.split("/").pop()], v.$ref);
      for (const child of Object.values(v)) verifyRefs(child);
    };
    verifyRefs(spec);

    const protectedRes = await fetch(`${base}/api/kategori`);
    assert.equal(protectedRes.status, 401);
    assert.equal((await protectedRes.json()).message, "Authorization token tidak ditemukan.");
    assert.equal(databaseCalls, 1);

    const loginRes = await fetch(`${base}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(loginRes.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});