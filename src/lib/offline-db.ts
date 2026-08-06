import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { PrismaClient } from "@/generated/prisma/client";

export function isOfflineMode() {
  const v = process.env.OFFLINE_MODE?.toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

export function getPgliteDataDir() {
  return (
    process.env.PGLITE_DATA_DIR ??
    path.resolve(process.cwd(), ".offline-data", "pglite")
  );
}

export function getMigrationsDir() {
  return (
    process.env.PRISMA_MIGRATIONS_DIR ??
    path.resolve(process.cwd(), "prisma", "migrations")
  );
}

let pgliteSingleton: PGlite | undefined;
let prismaSingleton: PrismaClient | undefined;
let readyPromise: Promise<void> | undefined;

export function getPglite(): PGlite {
  if (!pgliteSingleton) {
    const dataDir = getPgliteDataDir();
    mkdirSync(dataDir, { recursive: true });
    pgliteSingleton = new PGlite(dataDir);
  }
  return pgliteSingleton;
}

export async function closeOfflineDb() {
  if (pgliteSingleton) {
    await pgliteSingleton.close();
    pgliteSingleton = undefined;
    prismaSingleton = undefined;
    readyPromise = undefined;
  }
}

async function applyMigrations(client: PGlite) {
  await client.exec(`
    CREATE TABLE IF NOT EXISTS _offline_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const migrationsDir = getMigrationsDir();
  if (!existsSync(/*turbopackIgnore: true*/ migrationsDir)) {
    throw new Error(`Migrations directory not found: ${migrationsDir}`);
  }

  const dirs = readdirSync(/*turbopackIgnore: true*/ migrationsDir)
    .filter((name) => {
      const full = path.join(/*turbopackIgnore: true*/ migrationsDir, name);
      return (
        statSync(/*turbopackIgnore: true*/ full).isDirectory() &&
        existsSync(
          path.join(/*turbopackIgnore: true*/ full, "migration.sql"),
        )
      );
    })
    .sort();

  for (const id of dirs) {
    const existing = await client.query<{ id: string }>(
      "SELECT id FROM _offline_migrations WHERE id = $1",
      [id],
    );
    if (existing.rows.length > 0) continue;

    const sql = readFileSync(
      /*turbopackIgnore: true*/ path.join(
        /*turbopackIgnore: true*/ migrationsDir,
        id,
        "migration.sql",
      ),
      "utf8",
    );
    await client.exec(sql);
    await client.query("INSERT INTO _offline_migrations (id) VALUES ($1)", [id]);
  }
}

/** Wait for WASM Postgres + apply pending SQL migrations. */
export function ensureOfflineDbReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      const client = getPglite();
      await client.waitReady;
      await applyMigrations(client);
    })();
  }
  return readyPromise;
}

export function createOfflinePrisma(): PrismaClient {
  if (prismaSingleton) return prismaSingleton;
  const adapter = new PrismaPGlite(getPglite());
  prismaSingleton = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
  return prismaSingleton;
}
