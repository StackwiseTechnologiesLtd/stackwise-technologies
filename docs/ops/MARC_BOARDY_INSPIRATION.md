# Marc × Boardy inspiration

[Boardy](https://www.boardy.ai/) is an AI **superconnector**: conversational intake, mutual-fit matching, double opt-in, then intro + scheduling. Marc is Stackwise’s **in-house operator** (Growth, CRM, delivery, approvals)—not a public 400k-person graph.

This doc maps what to borrow from Boardy and what we already ship.

## North star

| | Boardy | Marc |
| --- | --- | --- |
| Outcome | Good meetings between strangers | Good diagnostics and signed builds for Stackwise |
| Trust | Both sides opt in | Operator approves every client-visible send |
| Quality | Refuse weak intros | Refuse weak outreach (`low_fit`, LinkedIn noise) |

## Shipped (Boardy-adjacent)

| Pattern | Where |
| ------- | ----- |
| Approve before send | `/admin/approvals`, Slack yes/no |
| Draft → revise → queue | Outreach, follow-ups, `linkedin_reply` + `PendingQuestion` |
| Explain fit | `src/lib/ops/marc-fit.ts` — Fit / Friction / Risk on LinkedIn drafts; outreach skips `low_fit` in approval mode |
| Operator memory | `marc_operator_context` — focus / tone / never-say; `save focus to …`; auto-capture from chat; injected via `marc-chat-facts.ts` |
| Outcome funnel | `outreach stats` → `marc-outcome-funnel.ts` (drafted → sent → replied → booked) |
| Operator brief | `formatMarcCompanyBrief`, company pulse |
| Cross-channel parity | Admin chat + Slack + `marc_conversations` |

## Priority backlog

1. **Operator + ICP profile** — durable memory (tone, focus, “never say”) injected into chat facts, not only per-turn pulse.
2. **Outcome funnel** — drafted → approved → sent → replied → booked → won; weekly Marc stats.
3. **Google Calendar** — propose slots in drafts; CC-Marc booking after approval (diagnostic CTA).
4. **Handoff ingest** — external AI drafts → Approvals (Boardy “ChatGPT emails Boardy” pattern).
5. **First-run onboarding** — 3–4 discovery turns on first Slack/admin thread.
6. **Lead scoring graph** — embeddings or structured fit on `growth_leads` + CRM (agency-sized “world model”).

## Do not copy

- Public superconnector positioning or unlimited intro volume.
- Hiding gates—Approvals UI is a feature.
- Consumer channels (WhatsApp, phone, meeting bot) before calendar + email CC deliver agency value.

## Related

- [AGENCY_OPERATING_MODEL.md](./AGENCY_OPERATING_MODEL.md)
- [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md)
- [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md)