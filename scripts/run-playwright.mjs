
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, "..");
const projectName = basename(process.cwd());

const cacheDir =
  process.env.PLAYWRIGHT_TRANSFORM_CACHE_DIR ||
  resolve(
    repoRoot,
    "tmp",
    "playwright-transform-cache",
    projectName
  );

// Ensure persistent project-specific cache exists.
mkdirSync(cacheDir, { recursive: true });

// Forward all CLI arguments received from Nx.
const args = process.argv.slice(2);

console.log(`[Playwright] Project: ${projectName}`);
console.log(`[Playwright] Transform cache: ${cacheDir}`);

const result = spawnSync(
  "pnpm",
  ["exec", "playwright", "test", ...args],
  {
    cwd: process.cwd(),
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      PLAYWRIGHT_TRANSFORM_CACHE_DIR: cacheDir,
    },
  }
);

if (result.error) {
  console.error("[Playwright] Execution failed:", result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
