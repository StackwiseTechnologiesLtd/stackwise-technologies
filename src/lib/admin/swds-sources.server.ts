import fs from "node:fs";
import path from "node:path";

const SWDS_DIR = path.join(process.cwd(), "src/components/swds");
const SKIP = new Set(["chart-kit", "cx", "icons", "index"]);

export function loadSwdsComponentSources(): Record<string, string> {
  const out: Record<string, string> = {};
  if (!fs.existsSync(SWDS_DIR)) return out;
  for (const file of fs.readdirSync(SWDS_DIR)) {
    if (!/\.tsx$/.test(file)) continue;
    const slug = file.replace(/\.tsx$/, "");
    if (SKIP.has(slug)) continue;
    out[slug] = fs.readFileSync(path.join(SWDS_DIR, file), "utf8");
  }
  return out;
}