#!/usr/bin/env node
/**
 * Offline launcher — embedded PGlite DB, no Docker/Postgres required.
 *
 * Usage (from repo):  npm run offline:start
 * Portable package:   node scripts/start.mjs
 */
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import open from "open";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findRoot() {
  const portableMarker = path.resolve(__dirname, "../PORTABLE_ROOT");
  if (existsSync(portableMarker)) return path.resolve(__dirname, "..");
  const repo = path.resolve(__dirname, "../..");
  if (existsSync(path.join(repo, "package.json"))) return repo;
  return path.resolve(__dirname, "..");
}

const root = findRoot();
const isPortable = existsSync(path.join(root, "PORTABLE_ROOT"));
const port = Number(process.env.PORT || 3456);
const host = process.env.HOST || "127.0.0.1";
const url = `http://${host}:${port}`;

const dataRoot = path.join(root, "offline-data");
const pgliteDir = path.join(dataRoot, "pglite");
const uploadsDir = path.join(dataRoot, "uploads");
const seedTemplate = path.join(root, "offline-data-seed", "pglite");

mkdirSync(uploadsDir, { recursive: true });

if (!existsSync(pgliteDir) && existsSync(seedTemplate)) {
  console.log("→ Copying seeded offline database…");
  cpSync(seedTemplate, pgliteDir, { recursive: true });
} else {
  mkdirSync(pgliteDir, { recursive: true });
}

process.env.OFFLINE_MODE = "true";
process.env.PGLITE_DATA_DIR = pgliteDir;
process.env.PRISMA_MIGRATIONS_DIR = path.join(root, "prisma", "migrations");
process.env.STORAGE_DRIVER = "local";
process.env.STORAGE_LOCAL_PATH = uploadsDir;
process.env.DEV_AUTH_BYPASS = process.env.DEV_AUTH_BYPASS ?? "true";
process.env.DEV_AUTH_ROLE = process.env.DEV_AUTH_ROLE ?? "ADMIN";
process.env.AUTH_SECRET =
  process.env.AUTH_SECRET ?? "offline-space-cots-dev-secret";
process.env.NEXTAUTH_URL = process.env.NEXTAUTH_URL ?? url;
process.env.PORT = String(port);
process.env.HOSTNAME = host;
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgresql://offline:offline@127.0.0.1:5432/offline";

const runtimeDbUrl = pathToFileURL(
  existsSync(path.join(__dirname, "offline-db-runtime.mjs"))
    ? path.join(__dirname, "offline-db-runtime.mjs")
    : path.join(root, "scripts", "offline-db-runtime.mjs"),
).href;

function runCommand(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: root,
      env: process.env,
      stdio: "inherit",
      ...opts,
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`));
    });
  });
}

async function prepareDatabase() {
  const { ensureOfflineDbReady, getUserCount, closeOfflineDb } =
    await import(runtimeDbUrl);

  console.log("→ Preparing embedded database…");
  await ensureOfflineDbReady();
  const count = await getUserCount();
  await closeOfflineDb();

  if (count === 0) {
    if (isPortable) {
      throw new Error(
        "Offline DB is empty and no seed template was bundled. Rebuild with npm run offline:build",
      );
    }
    console.log("→ Seeding demo data…");
    await runCommand(process.execPath, [
      "--import",
      "tsx",
      path.join(root, "prisma", "seed.ts"),
    ]);
  } else {
    console.log(`→ Database ready (${count} users)`);
  }
}

function waitForServer(timeoutMs = 90_000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error("Server did not become ready in time"));
          return;
        }
        setTimeout(tryOnce, 400);
      });
    };
    tryOnce();
  });
}

async function main() {
  console.log("");
  console.log("══════════════════════════════════════════");
  console.log("  Space COTS DB — Offline");
  console.log("══════════════════════════════════════════");
  console.log(`  Data: ${dataRoot}`);
  console.log(`  URL:  ${url}`);
  console.log("");

  await prepareDatabase();

  let child;
  const standaloneServer = isPortable
    ? path.join(root, "app", "server.js")
    : path.join(root, ".next", "standalone", "server.js");

  if (existsSync(standaloneServer)) {
    const cwd = path.dirname(standaloneServer);
    child = spawn(process.execPath, [standaloneServer], {
      cwd,
      env: { ...process.env },
      stdio: "inherit",
    });
  } else {
    console.log(
      "→ No production build found — starting Next.js dev server.\n  Tip: npm run offline:build  (creates a portable folder)",
    );
    child = spawn(
      process.platform === "win32" ? "npm.cmd" : "npm",
      ["run", "dev"],
      { cwd: root, env: process.env, stdio: "inherit", shell: true },
    );
  }

  const shutdown = () => {
    if (child && !child.killed) child.kill("SIGTERM");
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  try {
    await waitForServer();
    console.log(`✓ Ready — opening ${url}`);
    await open(url);
  } catch (err) {
    console.warn("Could not auto-open browser:", err.message);
    console.warn(`Open manually: ${url}`);
  }

  child.on("exit", (code) => process.exit(code ?? 0));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
