#!/usr/bin/env node
/**
 * Pull component source via Ingot UI MCP (same backend as "Copy React" on ingotui.com when logged in).
 *
 *   INGOT_API_KEY=fu_… npm run ingot:pull:mcp -- auton-event-volume-16940625
 *
 * Create a key at https://ingotui.com/account
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const MCP_URL = "https://mcp.ingotui.com/mcp";

function targetPath(target) {
  if (target.startsWith("components/ingot/")) {
    return path.join(root, "src", target);
  }
  if (target.startsWith("styles/ingot/")) {
    return path.join(root, "src", target);
  }
  return path.join(root, target);
}

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function inferEntry(slug) {
  const parts = slug.split("-");
  const system = parts[0] ?? "ingot";
  let rest = parts.slice(1);
  if (rest.length > 0 && /^\d{5,}$/.test(rest[rest.length - 1] ?? "")) {
    rest = rest.slice(0, -1);
  }
  const title =
    rest.join(" ").replace(/\b\w/g, (c) => c.toUpperCase()).trim() || slug;
  const tier = system === "loopo" ? "free" : "pro";
  return {
    slug,
    title,
    description: `From Ingot UI (${system}). Synced via MCP get_component_code.`,
    category: "dashboard-blocks",
    tier,
    system,
  };
}

function parseMcpBody(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    return JSON.parse(trimmed);
  }
  for (const line of trimmed.split("\n")) {
    if (line.startsWith("data: ")) {
      const payload = line.slice(6).trim();
      if (payload && payload !== "[DONE]") {
        try {
          return JSON.parse(payload);
        } catch {
          /* continue */
        }
      }
    }
  }
  throw new Error(`Unrecognized MCP response: ${trimmed.slice(0, 400)}`);
}

async function mcpRequest(apiKey, body, sessionId) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    Authorization: `Bearer ${apiKey}`,
  };
  if (sessionId) headers["mcp-session-id"] = sessionId;

  const res = await fetch(MCP_URL, { method: "POST", headers, body: JSON.stringify(body) });
  const nextSession = res.headers.get("mcp-session-id") ?? sessionId;
  const text = await res.text();
  if (!res.ok && !text.includes("jsonrpc")) {
    throw new Error(`${res.status} ${text.slice(0, 300)}`);
  }
  const data = parseMcpBody(text);
  if (data.error) {
    throw new Error(data.error.message ?? JSON.stringify(data.error));
  }
  return { sessionId: nextSession, data };
}

function extractFilesFromToolResult(result) {
  if (!result) return null;

  const structured = result.structuredContent;
  if (structured?.files?.length) return structured;

  const textBlock = result.content?.find((c) => c.type === "text")?.text;
  if (textBlock) {
    try {
      const parsed = JSON.parse(textBlock);
      if (parsed.files?.length) return parsed;
      if (parsed.registryItem?.files?.length) return parsed.registryItem;
    } catch {
      /* not JSON */
    }
  }

  return null;
}

function writeFiles(registry) {
  let n = 0;
  for (const file of registry.files ?? []) {
    const target = file.target ?? file.path;
    const content = file.content;
    if (!target || content == null) continue;
    const dest = targetPath(target);
    mkdirp(path.dirname(dest));
    fs.writeFileSync(dest, content, "utf8");
    console.log(`✓ ${target}`);
    n += 1;
  }
  return n;
}

function upsertExtraCatalog(entries) {
  const extraPath = path.join(root, "src/lib/admin/ingot-component-extra.ts");
  let existing = [];
  if (fs.existsSync(extraPath)) {
    const src = fs.readFileSync(extraPath, "utf8");
    const match = src.match(/INGOT_COMPONENT_EXTRA[^=]*=\s*(\[[\s\S]*?\]);/);
    if (match) {
      try {
        existing = Function(`"use strict"; return (${match[1]});`)();
      } catch {
        existing = [];
      }
    }
  }
  const bySlug = new Map(existing.map((e) => [e.slug, e]));
  for (const e of entries) bySlug.set(e.slug, e);
  const merged = [...bySlug.values()].sort((a, b) => a.slug.localeCompare(b.slug));
  const lines = [
    `/** Pro / non-Loopo items from \`npm run ingot:pull:mcp\` — do not edit by hand. */`,
    `import type { IngotComponentEntry } from "./ingot-component-types";`,
    ``,
    `export const INGOT_COMPONENT_EXTRA: IngotComponentEntry[] = [`,
    ...merged.map(
      (e) =>
        `  { slug: ${JSON.stringify(e.slug)}, title: ${JSON.stringify(e.title)}, description: ${JSON.stringify(e.description)}, category: ${JSON.stringify(e.category)}, tier: ${JSON.stringify(e.tier)}, system: ${JSON.stringify(e.system)} },`,
    ),
    `];`,
    ``,
  ];
  fs.writeFileSync(extraPath, lines.join("\n"), "utf8");
  console.log(`✓ src/lib/admin/ingot-component-extra.ts (${merged.length} extra entries)`);
}

async function pullSlug(apiKey, slug) {
  let sessionId;
  ({ sessionId } = await mcpRequest(
    apiKey,
    {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "stackwise-ingot-pull", version: "1.0.0" },
      },
    },
    sessionId,
  ));

  await mcpRequest(
    apiKey,
    { jsonrpc: "2.0", method: "notifications/initialized", params: {} },
    sessionId,
  );

  const { data } = await mcpRequest(
    apiKey,
    {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "get_component_code",
        arguments: { slug },
      },
    },
    sessionId,
  );

  const registry = extractFilesFromToolResult(data.result);
  if (!registry?.files?.length) {
    throw new Error(
      `No files for slug ${slug}. Try search_components on ingotui.com/MCP for the exact slug.`,
    );
  }
  const written = writeFiles(registry);
  if (written === 0) throw new Error(`No writable files for ${slug}`);
  return inferEntry(slug);
}

async function main() {
  const apiKey = process.env.INGOT_API_KEY?.trim();
  if (!apiKey) {
    console.error(
      "Set INGOT_API_KEY (create at https://ingotui.com/account). Pro copy on the site uses the same MCP backend.",
    );
    process.exit(1);
  }

  const slugs = process.argv.slice(2).filter((s) => !s.startsWith("-"));
  if (slugs.length === 0) {
    console.error("Usage: INGOT_API_KEY=fu_… npm run ingot:pull:mcp -- <slug> [slug…]");
    console.error("Example: INGOT_API_KEY=fu_… npm run ingot:pull:mcp -- auton-event-volume-16940625");
    process.exit(1);
  }

  const catalogEntries = [];
  for (const slug of slugs) {
    console.log(`\n→ ${slug}`);
    catalogEntries.push(await pullSlug(apiKey, slug));
  }
  upsertExtraCatalog(catalogEntries);
  console.log("\nMCP pull complete. Open /admin/brand/components to preview and copy.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});