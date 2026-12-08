import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  for (const filename of [".env.local", ".env"]) {
    const envPath = path.join(process.cwd(), filename);
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      if (!process.env[key]) process.env[key] = trimmed.slice(eq + 1).trim();
    }
  }
}

loadEnv();
process.env.GROWTH_OUTREACH_BRAND = "stackwise";

import { neon } from "@neondatabase/serverless";
import { getIcpConfig } from "../src/lib/growth/repository";
import { buildPersonalizedEmailDraft } from "../src/lib/growth/personalized-email-draft";
import { outreachAddressee } from "../src/lib/growth/outreach-voice";
import { requestOperatorApproval } from "../src/lib/ops/approvals";

async function main() {
  const sql = neon(process.env.DATABASE_URL!);
  const config = await getIcpConfig();
  const rows = await sql`
    SELECT i.id, i.run_id, i.company_name,
           l.full_name, l.role_title, l.company_name AS lead_company, l.composite_score,
           l.profile_summary, s.body_text, s.context_summary
    FROM growth_outreach_items i
    JOIN growth_leads l ON l.id = i.lead_id
    LEFT JOIN growth_signals s ON s.id = l.signal_id
    WHERE i.status = 'awaiting_approval'
      AND i.company_name <> 'Boldwise'
  `;

  const updated: Array<{ company: string; subject: string; first: string }> = [];
  let runId = "";
  for (const row of rows) {
    runId = String(row.run_id);
    const company = String(row.lead_company ?? row.company_name ?? "");
    const draft = await buildPersonalizedEmailDraft({
      platform: "linkedin",
      authorName: outreachAddressee(String(row.full_name), company),
      roleTitle: row.role_title,
      companyName: company,
      bodyText: String(row.body_text ?? ""),
      contextSummary: row.context_summary,
      profileSummary: row.profile_summary,
      compositeScore: Number(row.composite_score ?? 0),
      scoreReasons: [],
      config,
      voice: "company",
      skipScoreThreshold: true,
    });
    const opening = draft.body.trim().slice(0, 100);
    if (/^(hi[, ]*)?(i|i'm|i’d|i've)\b/i.test(opening) || /Daniel|Teddy/i.test(draft.body)) {
      throw new Error(`Company draft for ${company} still reads as a person: ${opening}`);
    }
    await sql`
      UPDATE growth_outreach_items
      SET subject_line = ${draft.subject}, body_text = ${draft.body}, used_ai = ${draft.usedAi}
      WHERE id = ${row.id}::uuid
    `;
    updated.push({
      company,
      subject: draft.subject,
      first: draft.body.replace(/\s+/g, " ").slice(0, 160),
    });
  }

  const all = await sql`
    SELECT recipient_name, recipient_email, subject_line
    FROM growth_outreach_items
    WHERE run_id = ${runId}::uuid AND status = 'awaiting_approval'
    ORDER BY created_at
  `;
  const preview = all
    .map((item) => `${item.recipient_name} <${item.recipient_email}> — ${item.subject_line}`)
    .join("\n");
  await requestOperatorApproval({
    kind: "outreach_send",
    resourceKey: runId,
    title: `Send ${all.length} outreach emails`,
    summary: `These drafts are ready. Approving sends them. Boldwise is from Daniel. The others are from Stackwise.\n\n${preview}`,
    payload: { runId },
  });

  console.log(JSON.stringify({ updated }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
