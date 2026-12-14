# Admin members & portal access

**Route:** `/admin/members` (Agency → **Members**). **Owners only** (`ADMIN_EMAILS`).

## What it replaces

Instagram **Team access** and content-calendar **Team access** are consolidated here. Old URLs redirect to `/admin/members`.

## Invite flow

1. **+ Invite member** opens the **access modal** (grouped like the Roles & access tab).
2. Work email, optional **display name** (Inkfolk avatar seed) and **avatar gender**, then check every **Agency / Revenue / Brand / Pipeline** area they should see (at least one).
3. If **Instagram DM** is checked, optional account scope (one connected account or all).
4. **Quick role presets** (Phase G): Sales, Delivery, Finance, Instagram operator — fill scopes; owners remain on `ADMIN_EMAILS` only.
5. No invite email — member uses `/admin/login` OTP with that exact email. Sidebar only shows granted sections.

## Data

| Store                             | Table                                                           |
| --------------------------------- | --------------------------------------------------------------- |
| Portal scope selection            | `admin_portal_scope_grants` (`scopes` JSON array)               |
| Instagram operators (synced)      | `instagram_operator_grants`                                     |
| Content calendar editors (synced) | `content_calendar_operator_grants`                              |
| Owners                            | `ADMIN_EMAILS` env (not in DB)                                  |
| Agents                            | Synthetic rows (e.g. **Marc 19** — marketing ops; no OTP login) |

API: `GET/POST/DELETE /api/admin/members` (owners only). Legacy `*/grants` routes remain for compatibility but the UI uses the members API.

## Other access types

**Brand guidelines clients** — still per-brand on `/admin/brand-portal`, not mixed into portal operator grants.

See **Roles & access** tab on the members page for the owner vs portal matrix.
