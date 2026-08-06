#!/usr/bin/env node
/**
 * Build a portable offline package (zip + folder).
 * Double-click Start scripts — no Docker, no system Postgres.
 */
import { spawn } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const outDir = path.join(root, "dist-offline", "SpaceCotsDB-Offline");
const seedWork = path.join(root, ".offline-build-seed");

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: root,
      env: { ...process.env, ...opts.env },
      stdio: "inherit",
      shell: opts.shell ?? false,
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} failed: ${code}`));
    });
  });
}

async function buildSeedTemplate() {
  console.log("\n→ Building seeded PGlite database…");
  rmSync(seedWork, { recursive: true, force: true });
  mkdirSync(seedWork, { recursive: true });

  process.env.OFFLINE_MODE = "true";
  process.env.PGLITE_DATA_DIR = seedWork;
  process.env.PRISMA_MIGRATIONS_DIR = path.join(root, "prisma", "migrations");
  process.env.DATABASE_URL =
    "postgresql://offline:offline@127.0.0.1:5432/offline";

  const runtimeUrl = pathToFileURL(
    path.join(__dirname, "offline-db-runtime.mjs"),
  ).href;
  const { ensureOfflineDbReady, closeOfflineDb } = await import(runtimeUrl);
  await ensureOfflineDbReady();
  await closeOfflineDb();

  await run(process.execPath, ["--import", "tsx", "prisma/seed.ts"], {
    env: {
      OFFLINE_MODE: "true",
      PGLITE_DATA_DIR: seedWork,
      PRISMA_MIGRATIONS_DIR: path.join(root, "prisma", "migrations"),
      DATABASE_URL: "postgresql://offline:offline@127.0.0.1:5432/offline",
    },
  });
}

async function zipDirectory(sourceDir, outZip) {
  const { execFileSync } = await import("node:child_process");
  try {
    execFileSync("zip", ["-r", "-q", outZip, "."], {
      cwd: sourceDir,
      stdio: "inherit",
    });
  } catch {
    // Fallback: leave folder only if zip binary missing
    console.warn("zip CLI not available — folder package created without .zip");
  }
}

async function main() {
  console.log("══════════════════════════════════════════");
  console.log("  Build offline portable package");
  console.log("══════════════════════════════════════════");

  // Avoid previous package contents being typechecked / traced into the build
  rmSync(path.join(root, "dist-offline"), { recursive: true, force: true });

  await run(process.platform === "win32" ? "npx.cmd" : "npx", [
    "prisma",
    "generate",
  ]);
  await run(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"], {
    shell: true,
  });

  await buildSeedTemplate();

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const standalone = path.join(root, ".next", "standalone");
  if (!existsSync(path.join(standalone, "server.js"))) {
    throw new Error("standalone server.js missing — check next.config output");
  }

  console.log("\n→ Assembling package…");
  cpSync(standalone, path.join(outDir, "app"), { recursive: true });

  // static + public for Next standalone
  mkdirSync(path.join(outDir, "app", ".next"), { recursive: true });
  if (existsSync(path.join(root, ".next", "static"))) {
    cpSync(
      path.join(root, ".next", "static"),
      path.join(outDir, "app", ".next", "static"),
      { recursive: true },
    );
  }
  if (existsSync(path.join(root, "public"))) {
    cpSync(path.join(root, "public"), path.join(outDir, "app", "public"), {
      recursive: true,
    });
  }

  // migrations + seed template + launchers
  cpSync(path.join(root, "prisma", "migrations"), path.join(outDir, "prisma", "migrations"), {
    recursive: true,
  });
  cpSync(seedWork, path.join(outDir, "offline-data-seed", "pglite"), {
    recursive: true,
  });

  mkdirSync(path.join(outDir, "scripts"), { recursive: true });
  cpSync(
    path.join(__dirname, "start.mjs"),
    path.join(outDir, "scripts", "start.mjs"),
  );
  cpSync(
    path.join(__dirname, "offline-db-runtime.mjs"),
    path.join(outDir, "scripts", "offline-db-runtime.mjs"),
  );

  // Portable needs node_modules for pglite/open used by start scripts
  // Prefer copying from standalone node_modules + ensure pglite present
  const nmSrc = path.join(root, "node_modules");
  const needPkgs = [
    "@electric-sql",
    "pglite-prisma-adapter",
    "open",
    "default-browser",
    "default-browser-id",
    "define-lazy-prop",
    "is-docker",
    "is-wsl",
    "is-inside-container",
    "wsl-utils",
    "bundle-name",
    "run-applescript",
  ];
  mkdirSync(path.join(outDir, "node_modules"), { recursive: true });
  for (const pkg of needPkgs) {
    const src = path.join(nmSrc, pkg);
    if (existsSync(src)) {
      cpSync(src, path.join(outDir, "node_modules", pkg), { recursive: true });
    }
  }
  // Also copy into app for server-side imports traced incompletely
  for (const pkg of ["@electric-sql", "pglite-prisma-adapter"]) {
    const src = path.join(nmSrc, pkg);
    const dest = path.join(outDir, "app", "node_modules", pkg);
    if (existsSync(src)) {
      mkdirSync(path.dirname(dest), { recursive: true });
      cpSync(src, dest, { recursive: true });
    }
  }

  writeFileSync(path.join(outDir, "PORTABLE_ROOT"), "1\n");

  writeFileSync(
    path.join(outDir, "Start-Space-COTS-DB.bat"),
    `@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20+ 가 필요합니다. https://nodejs.org 에서 설치 후 다시 실행하세요.
  pause
  exit /b 1
)
echo Space COTS DB Offline 시작 중...
node scripts\\start.mjs
pause
`,
  );

  writeFileSync(
    path.join(outDir, "Start-Space-COTS-DB.sh"),
    `#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 20+ required. Install from https://nodejs.org"
  exit 1
fi
echo "Starting Space COTS DB Offline..."
exec node scripts/start.mjs
`,
    { mode: 0o755 },
  );

  writeFileSync(
    path.join(outDir, "Start-Space-COTS-DB.command"),
    `#!/bin/bash
cd "$(dirname "$0")"
./Start-Space-COTS-DB.sh
`,
    { mode: 0o755 },
  );

  writeFileSync(
    path.join(outDir, "README-OFFLINE.txt"),
    `Space COTS DB — Offline Portable
================================

필요 조건
- Node.js 20 이상 (https://nodejs.org)
- 인터넷/Docker/PostgreSQL 불필요

실행
- Windows: Start-Space-COTS-DB.bat 더블클릭
- macOS:   Start-Space-COTS-DB.command 더블클릭
- Linux:   ./Start-Space-COTS-DB.sh

브라우저가 http://127.0.0.1:3456 으로 열립니다.
데이터는 offline-data/ 폴더에 저장됩니다.
초기 데모 계정: admin@space-cots.local / admin1234
               (DEV_AUTH_BYPASS=true 기본 — 로그인 없이 ADMIN)

종료: 터미널에서 Ctrl+C
`,
  );

  // Minimal package.json so node resolves modules from package root
  writeFileSync(
    path.join(outDir, "package.json"),
    JSON.stringify(
      {
        name: "space-cots-db-offline",
        private: true,
        type: "module",
        version: readFileSync(path.join(root, "package.json"), "utf8").match(
          /"version": "([^"]+)"/,
        )?.[1] ?? "0.1.0",
      },
      null,
      2,
    ),
  );

  const zipPath = path.join(root, "dist-offline", "SpaceCotsDB-Offline.zip");
  console.log("\n→ Creating zip…");
  await zipDirectory(outDir, zipPath);

  rmSync(seedWork, { recursive: true, force: true });

  console.log("\n✓ Done");
  console.log(`  Folder: ${outDir}`);
  console.log(`  Zip:    ${zipPath}`);
  console.log("\nCopy the folder (or zip) anywhere and run the Start script.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
