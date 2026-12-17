# Client-shared pages (access control)

Pages we send to clients outside admin must not rely on URL secrecy alone.

## Delivery portal (`/delivery/[token]`)

- **Invite** — per project + email in `agency_delivery_portal_invites` (90-day token, revocable).
- **First open** — invited person verifies with a **six-digit code** sent only if the typed email matches the invite.
- **Invite email** — includes a **one-tap link** (`?code=`) valid 15 minutes (same code as OTP store).
- **Session** — `sw_delivery_portal` cookie (7 days, path `/delivery`) bound to token hash + email.

Dev: OTP is logged when SMTP fails (`[delivery-portal] code=…`).

## Sample data

- **In-browser fixtures:** `/admin/projects/samples` (no DB).
- **Neon seed:** `npm run demos:delivery` — two projects, portal URLs printed to the terminal.

## Not yet gated the same way

- **Pay** (`/pay/[slug]`) — slug secrecy today; customer email on the link can back OTP later.
- **Agreements** (`/c/[slug]`) — public while status allows; client email on engagement can back OTP later.
- **Ops approve** (`/approve/[token]`) — intended for operators with the Slack/email link.

Reuse the delivery pattern (invite email + OTP subject hash + scoped session cookie) when hardening pay/contracts.