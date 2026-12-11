<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Stackwise UI (admin forms)

Use shared pickers from `@/components/stackwise` (date, time, color, file attachments, single/multi dropdowns). See `docs/engineering/STACKWISE_UI.md`. **Admin chrome and panels:** `docs/engineering/ADMIN_UI_STYLE_GUIDE.md` — one `AdminShell`, `ADMIN_PANEL*` / `--admin-*` tokens; no separate feature shells.

**Component gallery:** `/admin/brand/components` — catalog of `@/components/stackwise` and admin table primitives; cards open an interactive playground modal. Do not import `@/components/ingot` from product code.

## Stackwise integrations (agents)

- **Build plan:** `docs/INTEGRATIONS_BUILD_PLAN.md` — includes manual test flows and a progress sign-off table per phase. **Agency ops (delivery, alerts, projects):** `docs/AGENCY_OPS_BUILD_PLAN.md` — after integrations foundation.
- **CRM:** In-repo only (`src/lib/crm/`, `/admin/crm`). Data: `docs/vendor/TWENTY_REFERENCE.md`. UI/features (inspire or copy per AGPL): `docs/vendor/TWENTY_UI_AND_FEATURES.md`, `vendor/twenty/`. No hosted Twenty server or iframe.
- **Scope:** Ponytail-style minimal changes (`docs/engineering/ponytail.md`). No secrets in tracked files; run `node scripts/check-no-secrets.mjs` before PRs touching config.
- **Integrations → Marc:** One connector at a time; `docs/ops/INTEGRATIONS_AND_MARC_TOOLS.md`. CMND (`~/Documents/GitHub/cypruscodes/cmnd-ai-api`, `cmnd-ai-ui`) for tool/connection ideas only. Company context: [stackwisetechnologies.com/en](https://stackwisetechnologies.com/en).
- **Brand guidelines portal:** New client systems — follow `docs/engineering/BRAND_GUIDELINES_MASTER_PROMPT.md` (Opsis at `src/lib/branding/brands/opsis.ts` is the reference).
