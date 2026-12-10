import fs from "node:fs";
import path from "node:path";

const INGOT_DIR = path.join(process.cwd(), "src/components/ingot");

export function loadIngotComponentSources(): Record<string, string> {
  const out: Record<string, string> = {};
  if (!fs.existsSync(INGOT_DIR)) return out;
  for (const file of fs.readdirSync(INGOT_DIR)) {
    if (!/\.tsx?$/.test(file)) continue;
    const slug = file.replace(/\.tsx?$/, "");
    out[slug] = fs.readFileSync(path.join(INGOT_DIR, file), "utf8");
  }
  return out;
}