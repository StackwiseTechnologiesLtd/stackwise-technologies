import fs from "node:fs";
import path from "node:path";

const SWDS_DIR = path.join(process.cwd(), "src/components/swds");
const SKIP = new Set(["cx", "icons", "index"]);

export function loadSwdsComponentSources(): Record<string, string> {
  const out: Record<string, string> = {};
  if (!fs.existsSync(SWDS_DIR)) return out;
  for (const file of fs.readdirSync(SWDS_DIR)) {
    const m = file.match(/^(.+)\.(tsx|ts)$/);
    if (!m) continue;
    const slug = m[1]!;
    if (SKIP.has(slug)) continue;
    out[slug] = fs.readFileSync(path.join(SWDS_DIR, file), "utf8");
  }
  return out;
}