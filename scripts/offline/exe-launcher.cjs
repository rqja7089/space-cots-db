/**
 * Single-executable launcher (Node SEA).
 *
 * The whole app (Next.js standalone server + embedded PGlite database)
 * is stored as a zip asset inside the executable. On first run it is
 * extracted next to the exe, then the server is started in-process.
 *
 * No Node.js installation and no network access are required.
 */
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { createRequire } = require("node:module");
const { unzipSync } = require("fflate");

const APP_NAME = "SpaceCotsDB";
const DEFAULT_PORT = 3456;
const HOST = "127.0.0.1";

function sea() {
  try {
    return require("node:sea");
  } catch {
    return null;
  }
}

function log(msg) {
  process.stdout.write(`${msg}\n`);
}

function isWritable(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, `.write-test-${process.pid}`);
    fs.writeFileSync(probe, "x");
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function resolveDataRoot() {
  if (process.env.SPACE_COTS_DATA_DIR) {
    return path.resolve(process.env.SPACE_COTS_DATA_DIR);
  }

  const candidates = [
    path.join(path.dirname(process.execPath), `${APP_NAME}-data`),
    path.join(
      process.env.LOCALAPPDATA || path.join(os.homedir(), ".local", "share"),
      APP_NAME,
    ),
    path.join(os.tmpdir(), APP_NAME),
  ];

  for (const dir of candidates) {
    if (isWritable(dir)) return dir;
  }
  throw new Error("No writable directory found for application data");
}

function readAsset(name) {
  const s = sea();
  if (!s || typeof s.getAsset !== "function") {
    throw new Error("This build must run as a packaged executable");
  }
  return Buffer.from(s.getAsset(name));
}

function extractPayload(root) {
  const buildId = readAsset("build-id.txt").toString("utf8").trim();
  const markerPath = path.join(root, ".build-id");

  if (
    fs.existsSync(markerPath) &&
    fs.readFileSync(markerPath, "utf8").trim() === buildId &&
    fs.existsSync(path.join(root, "app", "server.js"))
  ) {
    return;
  }

  log("→ 최초 실행 준비 중… (수십 초 걸릴 수 있습니다)");

  // Keep user data across upgrades; replace program files only.
  for (const stale of ["app", "prisma", "offline-data-seed", "node_modules"]) {
    fs.rmSync(path.join(root, stale), { recursive: true, force: true });
  }

  const files = unzipSync(new Uint8Array(readAsset("payload.zip")));
  for (const [entry, data] of Object.entries(files)) {
    const target = path.join(root, entry);
    if (!target.startsWith(root)) continue;
    // Postgres requires its empty data directories to exist
    if (entry.endsWith("/")) {
      fs.mkdirSync(target, { recursive: true });
      continue;
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
  }

  fs.writeFileSync(markerPath, `${buildId}\n`);
  log("→ 준비 완료");
}

function portFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port, HOST);
  });
}

async function pickPort() {
  for (let port = DEFAULT_PORT; port < DEFAULT_PORT + 20; port += 1) {
    if (await portFree(port)) return port;
  }
  return DEFAULT_PORT;
}

function openBrowser(url) {
  const cmd =
    process.platform === "win32"
      ? ["cmd", ["/c", "start", "", url]]
      : process.platform === "darwin"
        ? ["open", [url]]
        : ["xdg-open", [url]];
  try {
    spawn(cmd[0], cmd[1], { detached: true, stdio: "ignore" }).unref();
  } catch {
    log(`브라우저를 직접 열어주세요: ${url}`);
  }
}

function waitForServer(url, timeoutMs = 120_000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error("서버가 시작되지 않았습니다"));
          return;
        }
        setTimeout(attempt, 400);
      });
    };
    attempt();
  });
}

async function main() {
  log("");
  log("══════════════════════════════════════════");
  log(`  ${APP_NAME} — Offline`);
  log("══════════════════════════════════════════");

  const root = resolveDataRoot();
  extractPayload(root);

  const dataDir = path.join(root, "offline-data");
  const pgliteDir = path.join(dataDir, "pglite");
  const uploadsDir = path.join(dataDir, "uploads");
  const seedTemplate = path.join(root, "offline-data-seed", "pglite");

  fs.mkdirSync(uploadsDir, { recursive: true });
  if (!fs.existsSync(pgliteDir) && fs.existsSync(seedTemplate)) {
    fs.cpSync(seedTemplate, pgliteDir, { recursive: true });
  }

  const port = await pickPort();
  const url = `http://${HOST}:${port}`;

  Object.assign(process.env, {
    NODE_ENV: "production",
    OFFLINE_MODE: "true",
    PGLITE_DATA_DIR: pgliteDir,
    PRISMA_MIGRATIONS_DIR: path.join(root, "prisma", "migrations"),
    STORAGE_DRIVER: "local",
    STORAGE_LOCAL_PATH: uploadsDir,
    DEV_AUTH_BYPASS: process.env.DEV_AUTH_BYPASS ?? "true",
    DEV_AUTH_ROLE: process.env.DEV_AUTH_ROLE ?? "ADMIN",
    AUTH_SECRET: process.env.AUTH_SECRET ?? "offline-space-cots-secret",
    NEXTAUTH_URL: url,
    DATABASE_URL: "postgresql://offline:offline@127.0.0.1:5432/offline",
    PORT: String(port),
    HOSTNAME: HOST,
  });

  log(`  데이터: ${dataDir}`);
  log(`  주소:   ${url}`);
  log("");
  log("→ 서버 시작 중…");

  const serverJs = path.join(root, "app", "server.js");
  const appRequire = createRequire(serverJs);
  appRequire(serverJs);

  try {
    await waitForServer(url);
    log(`✓ 준비 완료 — 브라우저를 엽니다`);
    openBrowser(url);
  } catch (err) {
    log(`⚠ ${err.message} — 직접 열어보세요: ${url}`);
  }

  log("");
  log("종료하려면 이 창을 닫거나 Ctrl+C 를 누르세요.");
}

main().catch((err) => {
  console.error("\n실행 실패:", err);
  process.exitCode = 1;
  // Keep console open when double-clicked on Windows
  if (process.platform === "win32") {
    try {
      fs.readSync(0, Buffer.alloc(1), 0, 1, null);
    } catch {
      // ignore
    }
  }
});
