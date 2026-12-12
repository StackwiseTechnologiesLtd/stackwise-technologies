#!/usr/bin/env node
/**
 * @deprecated Sample agreements for UI dev only. Remove with `npm run demos:remove`.
 * Do not run against production operator databases.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { neon } from "@neondatabase/serverless";

function loadEnvFile(filename) {
  const envPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set (.env.local).");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

const agreements = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    slug: "demo-northwind",
    reference: "SWA-DEMO0001",
    title: "Website rebuild — Northwind Studio",
    documentKind: "sow",
    customerName: "Amina Okonkwo",
    customerEmail: "amina@northwind.example",
    companyName: "Northwind Studio",
    brief: "Rebuild the marketing site and a small client portal. Homepage, project index, and a contact flow.",
    notes: "Deposit on kickoff. Balance on launch.",
    body: [
      "# Statement of Work",
      "",
      "Northwind Studio engages Stackwise Technologies to rebuild the public site and a private client portal.",
      "",
      "## Scope",
      "",
      "- Homepage and project index",
      "- Contact flow",
      "- Client portal for file handoff",
      "",
      "## Commercials",
      "",
      "USD 4,800 on kickoff. USD 7,200 on launch.",
    ].join("\n"),
    status: "IN_PROGRESS",
    sentAt: "2026-11-02T09:00:00.000Z",
    acceptedAt: "2026-11-04T15:00:00.000Z",
    acceptedByName: "Amina Okonkwo",
    phase: "active",
    headline: "Design is in review. Build starts after sign-off.",
    detail: "Homepage direction is approved. The portal login is still in design.",
    milestones: [
      { id: "nw-1", title: "Kickoff and sitemap", status: "done", note: "Signed off 4 Nov" },
      { id: "nw-2", title: "Visual design", status: "in_progress", note: "Homepage approved" },
      { id: "nw-3", title: "Build", status: "pending", note: null },
      { id: "nw-4", title: "Launch", status: "pending", note: null },
    ],
    createdAt: "2026-11-01T08:00:00.000Z",
    updatedAt: "2026-12-08T10:00:00.000Z",
    documents: [
      {
        id: "nw-pricing",
        name: "Pricing breakdown.xlsx",
        kind: "sheet",
        detail: "1 sheet",
        createdAt: "2026-11-04T15:00:00.000Z",
        note: "Kickoff and sitemap $4,800. Visual design $2,400. Site build $3,600. Launch $1,200.",
      },
      {
        id: "nw-kickoff",
        name: "Kickoff notes.md",
        kind: "text",
        detail: "1 page",
        createdAt: "2026-11-04T15:00:00.000Z",
        note: "Homepage direction is approved. The portal login is still in design.",
      },
    ],
    payments: [
      {
        id: "22222222-2222-4222-8222-222222222201",
        slug: "demo-nw-deposit",
        invoice: "SWA-DEMO-DEP1",
        amount: 4800,
        status: "PAID",
        sentAt: "2026-11-02T09:00:00.000Z",
        paidAt: "2026-11-03T11:20:00.000Z",
        name: "Kickoff and sitemap",
        lines: [{ name: "Kickoff and sitemap", quantity: 1, unitPriceUsd: 4800 }],
      },
      {
        id: "22222222-2222-4222-8222-222222222202",
        slug: "demo-nw-balance",
        invoice: "SWA-DEMO-BAL1",
        amount: 7200,
        status: "SENT",
        sentAt: "2026-12-01T09:00:00.000Z",
        paidAt: null,
        name: "Launch balance",
        lines: [
          { name: "Visual design", quantity: 1, unitPriceUsd: 2400 },
          { name: "Site build", quantity: 1, unitPriceUsd: 3600 },
          { name: "Launch", quantity: 1, unitPriceUsd: 1200 },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    slug: "demo-harbor",
    reference: "SWA-DEMO0002",
    title: "Brand system — Harbor & Co",
    documentKind: "sow",
    customerName: "Luis Ferreira",
    customerEmail: "luis@harbor.example",
    companyName: "Harbor & Co",
    brief: "A working brand system: logo lockups, color, type, and a one-page guidelines site.",
    notes: "Single invoice after the first review.",
    body: [
      "# Statement of Work",
      "",
      "Harbor & Co engages Stackwise Technologies for a brand system and a one-page guidelines site.",
      "",
      "Waiting on the client to accept this draft.",
    ].join("\n"),
    status: "SENT",
    sentAt: "2026-12-02T09:00:00.000Z",
    acceptedAt: null,
    acceptedByName: null,
    phase: "agreement",
    headline: "Sent. Waiting on the client.",
    detail: null,
    milestones: [
      { id: "hb-1", title: "Discovery", status: "pending", note: null },
      { id: "hb-2", title: "Guidelines site", status: "pending", note: null },
    ],
    createdAt: "2026-12-01T08:00:00.000Z",
    updatedAt: "2026-12-02T09:00:00.000Z",
    documents: [
      {
        id: "hb-questions",
        name: "Brand questionnaire.md",
        kind: "text",
        detail: "1 page",
        createdAt: "2026-12-02T09:00:00.000Z",
        note: "Waiting on logo lockups, color, and type before the guidelines site.",
      },
    ],
    payments: [
      {
        id: "22222222-2222-4222-8222-222222222203",
        slug: "demo-harbor-fee",
        invoice: "SWA-DEMO-HRB1",
        amount: 2500,
        status: "SENT",
        sentAt: "2026-12-02T09:00:00.000Z",
        paidAt: null,
        name: "Brand system fee",
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    slug: "demo-kiln",
    reference: "SWA-DEMO0003",
    title: "Maintenance retainer — Kiln Coffee",
    documentKind: "maintenance",
    customerName: "Nora Abebe",
    customerEmail: "nora@kilncoffee.example",
    companyName: "Kiln Coffee",
    brief: "Quarterly care for the shop site: content updates, uptime checks, and small fixes.",
    notes: "Retainer billed once for the quarter.",
    body: [
      "# Maintenance agreement",
      "",
      "Kiln Coffee engaged Stackwise Technologies for one quarter of site care. The quarter is complete.",
    ].join("\n"),
    status: "COMPLETED",
    sentAt: "2026-09-01T09:00:00.000Z",
    acceptedAt: "2026-09-02T12:00:00.000Z",
    acceptedByName: "Nora Abebe",
    phase: "complete",
    headline: "Quarter closed.",
    detail: "Content updates and the menu page shipped in October.",
    milestones: [
      { id: "kl-1", title: "October content pass", status: "done", note: "Menu page" },
      { id: "kl-2", title: "Uptime review", status: "done", note: null },
    ],
    createdAt: "2026-09-01T08:00:00.000Z",
    updatedAt: "2026-11-30T16:00:00.000Z",
    documents: [
      {
        id: "kl-close",
        name: "Quarter close.md",
        kind: "text",
        detail: "1 page",
        createdAt: "2026-11-30T16:00:00.000Z",
        note: "Content updates and the menu page shipped in October. The uptime review is done.",
      },
    ],
    payments: [
      {
        id: "22222222-2222-4222-8222-222222222204",
        slug: "demo-kiln-q",
        invoice: "SWA-DEMO-KLN1",
        amount: 1800,
        status: "PAID",
        sentAt: "2026-09-01T09:00:00.000Z",
        paidAt: "2026-09-03T10:00:00.000Z",
        name: "Q3 retainer",
      },
    ],
  },
];

for (const agreement of agreements) {
  await sql`
    INSERT INTO contract_engagements (
      id, slug, reference, title, document_kind,
      customer_name, customer_email, company_name,
      services_brief, commercial_notes, body_markdown,
      status, sent_at, accepted_at, accepted_by_name, delivery_phase,
      progress_headline, progress_detail, milestones, documents,
      created_at, updated_at
    ) VALUES (
      ${agreement.id}::uuid,
      ${agreement.slug},
      ${agreement.reference},
      ${agreement.title},
      ${agreement.documentKind},
      ${agreement.customerName},
      ${agreement.customerEmail},
      ${agreement.companyName},
      ${agreement.brief},
      ${agreement.notes},
      ${agreement.body},
      ${agreement.status},
      ${agreement.sentAt},
      ${agreement.acceptedAt},
      ${agreement.acceptedByName},
      ${agreement.phase},
      ${agreement.headline},
      ${agreement.detail},
      ${JSON.stringify(agreement.milestones)}::jsonb,
      ${JSON.stringify(agreement.documents ?? [])}::jsonb,
      ${agreement.createdAt},
      ${agreement.updatedAt}
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      status = EXCLUDED.status,
      services_brief = EXCLUDED.services_brief,
      commercial_notes = EXCLUDED.commercial_notes,
      body_markdown = EXCLUDED.body_markdown,
      sent_at = EXCLUDED.sent_at,
      accepted_at = EXCLUDED.accepted_at,
      accepted_by_name = EXCLUDED.accepted_by_name,
      delivery_phase = EXCLUDED.delivery_phase,
      progress_headline = EXCLUDED.progress_headline,
      progress_detail = EXCLUDED.progress_detail,
      milestones = EXCLUDED.milestones,
      documents = EXCLUDED.documents,
      updated_at = EXCLUDED.updated_at
  `;

  for (const payment of agreement.payments) {
    const lineItems = JSON.stringify(
      (payment.lines ?? [{ name: payment.name, quantity: 1, unitPriceUsd: payment.amount }]).map((line) => ({
        serviceId: "demo",
        name: line.name,
        quantity: line.quantity,
        unitPriceUsd: line.unitPriceUsd,
      })),
    );
    await sql`
      INSERT INTO payment_links (
        id, slug, customer_name, customer_email, currency,
        amount_usd, amount_local, exchange_rate, status, line_items,
        invoice_number, sent_at, paid_at, payment_source,
        amount_received_usd, amount_received_local, collected_at,
        contract_engagement_id, created_at, updated_at
      ) VALUES (
        ${payment.id}::uuid,
        ${payment.slug},
        ${agreement.customerName},
        ${agreement.customerEmail},
        'USD',
        ${payment.amount},
        ${payment.amount},
        1,
        ${payment.status},
        ${lineItems}::jsonb,
        ${payment.invoice},
        ${payment.sentAt},
        ${payment.paidAt},
        ${payment.status === "PAID" ? "MANUAL" : null},
        ${payment.status === "PAID" ? payment.amount : null},
        ${payment.status === "PAID" ? payment.amount : null},
        ${payment.paidAt},
        ${agreement.id}::uuid,
        ${payment.sentAt},
        ${payment.paidAt ?? payment.sentAt}
      )
      ON CONFLICT (id) DO UPDATE SET
        status = EXCLUDED.status,
        amount_usd = EXCLUDED.amount_usd,
        amount_local = EXCLUDED.amount_local,
        line_items = EXCLUDED.line_items,
        paid_at = EXCLUDED.paid_at,
        contract_engagement_id = EXCLUDED.contract_engagement_id,
        updated_at = EXCLUDED.updated_at
    `;
  }
}

console.log(`Seeded ${agreements.length} sample agreements.`);
