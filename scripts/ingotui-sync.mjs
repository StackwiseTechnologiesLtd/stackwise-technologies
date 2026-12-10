#!/usr/bin/env node
/**
 * Run `ingotui add …` then move new files from ./components/ingot → src/components/ingot.
 * Init: node scripts/ingotui-sync.mjs init
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const srcIngot = path.join(root, "src/components/ingot");
const rootIngot = path.join(root, "components/ingot");
const srcStyles = path.join(root, "src/styles/ingot");
const rootStyles = path.join(root, "styles/ingot");

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function moveDir(from, to) {
  if (!fs.existsSync(from)) return;
  mkdirp(to);
  for (const name of fs.readdirSync(from)) {
    const src = path.join(from, name);
    const dest = path.join(to, name);
    if (fs.existsSync(dest) && fs.statSync(src).mtimeMs <= fs.statSync(dest).mtimeMs) {
      continue;
    }
    fs.renameSync(src, dest);
  }
  if (fs.readdirSync(from).length === 0) fs.rmdirSync(from);
}

const args = process.argv.slice(2);
const sub = args[0] === "init" ? ["init"] : args[0] === "add" ? ["add", ...args.slice(1)] : ["add", ...args];

if (sub.length === 0 || (sub[0] === "add" && sub.length === 1)) {
  console.error("Usage: node scripts/ingotui-sync.mjs init | add <slug…>");
  process.exit(1);
}

const run = spawnSync("npx", ["ingotui@latest", ...sub], { cwd: root, stdio: "inherit", shell: true });
if (run.status !== 0) process.exit(run.status ?? 1);

moveDir(rootIngot, srcIngot);
moveDir(rootStyles, srcStyles);
try {
  if (fs.existsSync(path.join(root, "components")) && fs.readdirSync(path.join(root, "components")).length === 0) {
    fs.rmdirSync(path.join(root, "components"));
  }
} catch {
  /* ignore */
}

console.log("\n✓ Ingot files live under src/components/ingot and src/styles/ingot");