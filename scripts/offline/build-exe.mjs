#!/usr/bin/env node
/**
 * Build a self-contained executable (Node SEA).
 *
 * The produced binary embeds the Node.js runtime, the Next.js standalone
 * server and a seeded PGlite database, so target machines need neither
 * Node.js nor network access.
 *
 * Usage: node scripts/offline/build-exe.mjs [win-x64|linux-x64|darwin-arm64|darwin-x64]
 */
import { spawn } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const workDir = path.join(root, "dist-exe");
const portableDir = path.join(root, "dist-offline", "SpaceCotsDB-Offline");
const portableZip = path.join(root, "dist-offline", "SpaceCotsDB-Offline.zip");

const SENTINEL = "NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2";
const NODE_VERSION = process.version; // blob format is tied to the Node version

const TARGETS = {
  "win-x64": { file: "node.exe", out: "SpaceCotsDB.exe", archive: "exe" },
  "linux-x64": { file: "node", out: "SpaceCotsDB", archive: "tar.xz" },
  "darwin-x64": { file: "node", out: "SpaceCotsDB", archive: "tar.gz" },
  "darwin-arm64": { file: "node", out: "SpaceCotsDB", archive: "tar.gz" },
};

const target = process.argv[2] ?? "win-x64";
if (!TARGETS[target]) {
  console.error(`Unknown target: ${target}`);
  console.error(`Available: ${Object.keys(TARGETS).join(", ")}`);
  process.exit(1);
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: opts.cwd ?? root,
      env: { ...process.env, ...opts.env },
      stdio: "inherit",
      shell: opts.shell ?? false,
    });
    child.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`${cmd} ${args.join(" ")} failed (${code})`)),
    );
  });
}

async function ensurePortablePayload() {
  if (existsSync(portableZip) && existsSync(portableDir)) {
    console.log("→ Reusing existing portable package");
    return;
  }
  console.log("→ Building portable package first…");
  await run(process.execPath, [path.join(__dirname, "build-package.mjs")]);
}

async function fetchNodeBinary() {
  const { file, archive } = TARGETS[target];
  const cacheDir = path.join(workDir, ".node-cache", `${NODE_VERSION}-${target}`);
  const binPath = path.join(cacheDir, file);
  if (existsSync(binPath)) {
    console.log(`→ Using cached Node runtime for ${target}`);
    return binPath;
  }

  mkdirSync(cacheDir, { recursive: true });
  const base = `https://nodejs.org/dist/${NODE_VERSION}`;

  if (archive === "exe") {
    console.log(`→ Downloading node.exe (${NODE_VERSION}, ${target})…`);
    await run("curl", ["-fsSL", "-o", binPath, `${base}/${target}/node.exe`]);
  } else {
    const name = `node-${NODE_VERSION}-${target}.${archive}`;
    const tarball = path.join(cacheDir, name);
    console.log(`→ Downloading ${name}…`);
    await run("curl", ["-fsSL", "-o", tarball, `${base}/${name}`]);
    await run("tar", [
      "-xf",
      tarball,
      "-C",
      cacheDir,
      "--strip-components=2",
      `node-${NODE_VERSION}-${target}/bin/node`,
    ]);
    rmSync(tarball, { force: true });
  }

  chmodSync(binPath, 0o755);
  return binPath;
}

async function bundleLauncher() {
  console.log("→ Bundling launcher…");
  const outFile = path.join(workDir, "launcher.bundle.cjs");
  await run(
    process.platform === "win32" ? "npx.cmd" : "npx",
    [
      "esbuild",
      path.join(__dirname, "exe-launcher.cjs"),
      "--bundle",
      "--platform=node",
      "--format=cjs",
      "--target=node22",
      "--external:node:sea",
      `--outfile=${outFile}`,
    ],
    { shell: true },
  );
  return outFile;
}

async function buildBlob(launcherFile) {
  console.log("→ Generating SEA blob…");
  const buildId = `${new Date().toISOString()}-${statSync(portableZip).size}`;
  const buildIdFile = path.join(workDir, "build-id.txt");
  writeFileSync(buildIdFile, `${buildId}\n`);

  const configPath = path.join(workDir, "sea-config.json");
  const blobPath = path.join(workDir, "sea-prep.blob");
  writeFileSync(
    configPath,
    JSON.stringify(
      {
        main: launcherFile,
        output: blobPath,
        disableExperimentalSEAWarning: true,
        // Code cache is architecture specific and breaks cross-compilation
        useSnapshot: false,
        useCodeCache: false,
        assets: {
          "payload.zip": portableZip,
          "build-id.txt": buildIdFile,
        },
      },
      null,
      2,
    ),
  );

  await run(process.execPath, ["--experimental-sea-config", configPath]);
  return blobPath;
}

async function stripWindowsSignature(exePath) {
  // Injecting into the signed official node.exe invalidates its Authenticode
  // signature; removing it avoids "corrupted signature" warnings.
  const unsigned = `${exePath}.unsigned`;
  try {
    await run("osslsigncode", ["remove-signature", "-in", exePath, "-out", unsigned]);
    copyFileSync(unsigned, exePath);
    rmSync(unsigned, { force: true });
  } catch {
    console.warn("  (osslsigncode unavailable — keeping original signature)");
    rmSync(unsigned, { force: true });
  }
}

async function inject(nodeBinary, blobPath) {
  const { out } = TARGETS[target];
  const outPath = path.join(workDir, out);
  rmSync(outPath, { force: true });
  copyFileSync(nodeBinary, outPath);
  chmodSync(outPath, 0o755);

  if (target === "win-x64") {
    await stripWindowsSignature(outPath);
  }

  console.log("→ Injecting payload into the binary…");
  const args = [
    "postject",
    outPath,
    "NODE_SEA_BLOB",
    blobPath,
    "--sentinel-fuse",
    SENTINEL,
    "--overwrite",
  ];
  if (target.startsWith("darwin")) {
    args.push("--macho-segment-name", "NODE_SEA");
  }
  await run(process.platform === "win32" ? "npx.cmd" : "npx", args, {
    shell: true,
  });

  return outPath;
}

async function main() {
  console.log("══════════════════════════════════════════");
  console.log(`  Build self-contained executable (${target})`);
  console.log("══════════════════════════════════════════");

  mkdirSync(workDir, { recursive: true });
  await ensurePortablePayload();

  const nodeBinary = await fetchNodeBinary();
  const launcherFile = await bundleLauncher();
  const blobPath = await buildBlob(launcherFile);
  const outPath = await inject(nodeBinary, blobPath);

  const sizeMb = (statSync(outPath).size / 1024 / 1024).toFixed(1);
  console.log("\n✓ Done");
  console.log(`  ${outPath}  (${sizeMb} MB)`);
  console.log("\n이 파일 하나만 복사해서 실행하면 됩니다 (Node.js 불필요).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
