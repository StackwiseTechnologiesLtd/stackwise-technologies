#!/usr/bin/env node
/**
 * Regenerate installable PWA icons from the Stackwise mark (public/favicon.svg).
 * Requires: npx @resvg/resvg-js-cli (downloaded on first run).
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const svg = path.join(root, "public/favicon.svg");
const outDir = path.join(root, "public/icons");

const sizes = [
  ["icon-512.png", 512],
  ["icon-192.png", 192],
  ["apple-touch-icon.png", 180],
];

for (const [name, width] of sizes) {
  const out = path.join(outDir, name);
  const r = spawnSync(
    "npx",
    ["--yes", "@resvg/resvg-js-cli", "--fit-width", String(width), svg, out],
    { stdio: "inherit", cwd: root },
  );
  if (r.status !== 0) process.exit(r.status ?? 1);
}

console.log("Wrote PWA icons to public/icons/ from public/favicon.svg");