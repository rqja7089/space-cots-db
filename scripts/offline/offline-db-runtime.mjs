/**
 * Plain ESM helper for offline PGlite (no TS path aliases).
 * Used by scripts/offline/*.mjs and the portable package.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function resolvePackageRoot() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  // Repo layout: <root>/scripts/offline/this.mjs
  const repo = path.resolve(here, "../..");
  if (existsSync(path.join(repo, "package.json"))) return repo;
  // Portable layout: <root>/scripts/this.mjs
  return path.resolve(here, "..");
}

export function getPgliteDataDir() {
  return (
    process.env.PGLITE_DATA_DIR ??
    path.resolve(resolvePackageRoot(), "offline-data", "pglite")
  );
}

export function getMigrationsDir() {
  return (
    process.env.PRISMA_MIGRATIONS_DIR ??
    path.resolve(resolvePackageRoot(), "prisma", "migrations")
  );
}

let pgliteSingleton;
let readyPromise;

export async function getPglite() {
  if (!pgliteSingleton) {
    const { PGlite } = await import("@electric-sql/pglite");
    const dataDir = getPgliteDataDir();
    mkdirSync(dataDir, { recursive: true });
    pgliteSingleton = new PGlite(dataDir);
  }
  return pgliteSingleton;
}

async function applyMigrations(client) {
  await client.exec(`
    CREATE TABLE IF NOT EXISTS _offline_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const migrationsDir = getMigrationsDir();
  if (!existsSync(migrationsDir)) {
    throw new Error(`Migrations directory not found: ${migrationsDir}`);
  }

  const dirs = readdirSync(migrationsDir)
    .filter((name) => {
      const full = path.join(migrationsDir, name);
      return (
        statSync(full).isDirectory() &&
        existsSync(path.join(full, "migration.sql"))
      );
    })
    .sort();

  for (const id of dirs) {
    const existing = await client.query(
      "SELECT id FROM _offline_migrations WHERE id = $1",
      [id],
    );
    if (existing.rows.length > 0) continue;

    const sql = readFileSync(
      path.join(migrationsDir, id, "migration.sql"),
      "utf8",
    );
    console.log(`  migrate: ${id}`);
    await client.exec(sql);
    await client.query("INSERT INTO _offline_migrations (id) VALUES ($1)", [
      id,
    ]);
  }
}

export function ensureOfflineDbReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      const client = await getPglite();
      await client.waitReady;
      await applyMigrations(client);
    })();
  }
  return readyPromise;
}

export async function getUserCount() {
  await ensureOfflineDbReady();
  const client = await getPglite();
  try {
    const res = await client.query("SELECT COUNT(*)::int AS c FROM users");
    return Number(res.rows[0]?.c ?? 0);
  } catch {
    return 0;
  }
}

export async function closeOfflineDb() {
  if (pgliteSingleton) {
    await pgliteSingleton.close();
    pgliteSingleton = undefined;
    readyPromise = undefined;
  }
}
