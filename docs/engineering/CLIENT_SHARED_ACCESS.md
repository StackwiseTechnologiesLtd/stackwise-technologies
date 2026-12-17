# Client-shared pages (access control)

Pages we send to clients outside admin must not rely on URL secrecy alone.

## Delivery portal (`/delivery/[token]`)

- **Invite** — per project + email in `agency_delivery_portal_invites` (90-day token, revocable).
- **First open** — invited person verifies with a **six-digit code** sent only if the typed email matches the invite.
- **Invite email** — includes a **one-tap link** (`?code=`) valid 15 minutes (same code as OTP store).
- **Session** — `sw_delivery_portal` cookie (7 days, path `/delivery`) bound to token hash + email.

Dev: OTP is logged when SMTP fails (`[delivery-portal] code=…`).

## Dev-only fixtures

Sample delivery projects and the transactional **email preview gallery** are available only when `NODE_ENV=development` (or `ADMIN_DEV_PREVIEWS=1` on staging). Production returns 404 and hides nav links.

- `/admin/projects/samples` — static portal layout fixtures.
- `/admin/brand/email-samples` — template HTML with fixture metadata.
- `npm run demos:delivery` — seeds demo project UUIDs into Neon (listed only in dev).

## Not yet gated the same way

- **Pay** (`/pay/[slug]`) — slug secrecy today; customer email on the link can back OTP later.
- **Agreements** (`/c/[slug]`) — public while status allows; client email on engagement can back OTP later.
- **Ops approve** (`/approve/[token]`) — intended for operators with the Slack/email link.

Reuse the delivery pattern (invite email + OTP subject hash + scoped session cookie) when hardening pay/contracts.