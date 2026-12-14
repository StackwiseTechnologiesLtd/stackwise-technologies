# Phase G — Team / RBAC manual checklist

Parent: [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) (Phase G). Members UI: `/admin/members` — [ADMIN_MEMBERS.md](../engineering/ADMIN_MEMBERS.md).

## G.T1 — Role presets

1. Owners → **Invite member** → click **Sales** preset.
2. Confirm scopes: overview, CRM, growth (not revenue withdraw).
3. Repeat **Finance** → payment links, contracts, subscriptions, withdraw, audit logs.

## G.T2 — Route / API guards

1. Sign in as a portal member with **Instagram operator** only.
2. Sidebar shows Instagram; `/admin/payment-links` redirects to default allowed route.
3. `GET /api/admin/payment-links` → **403** (finance scope missing).

## G.T3 — Assignee + mine

1. CRM opportunity → **Assign to me** → saved view **Assigned to me** lists the deal.
2. Projects → **Assigned to me** checkbox filters projects after PATCH `assignToMe` on project detail (API: `PATCH /api/admin/projects/{id}` `{ "assignToMe": true }`).

## G.T4 — Audit

1. Change opportunity stage → activity timeline shows stage line with your email.
2. Resend invoice from payment link → `payment_audit_logs` metadata includes `adminEmail` (existing).

## Sign-off

- **2026-12-14 (agent):** Role presets in member modal; portal + CRM/projects/search API scope guards; assignee columns + mine filters; stage-change `actor_email`. Run `npm run db:migrate` for `0046_agency_assignees.sql`.
- Progress log updated in [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md).