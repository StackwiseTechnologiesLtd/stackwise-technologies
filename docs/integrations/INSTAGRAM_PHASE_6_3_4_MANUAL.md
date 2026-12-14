# Instagram Phase 6.3–6.4 — manual sign-off

Parent: [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md). **6.1** and **6.2** must be signed off first.

## 6.3 — Inbox sync + manual reply

| ID | Action | Pass when |
| --- | --- | --- |
| **6.3.T1** | Test account replies to auto-DM | Inbound row in `/admin/growth/instagram/inbox` |
| **6.3.T2** | Open thread | Outbound auto-DM + inbound reply in order |
| **6.3.T3** | Manual reply from admin | Delivered in Instagram app; outbound stored |
| **6.3.T4** | Reply outside messaging window | Clear error / failed row (no silent drop) |
| **6.3.T5** | Delivery log → conversation jump | Same thread for recipient |

## 6.4 — Growth/CRM bridge

| ID | Action | Pass when |
| --- | --- | --- |
| **6.4.T1** | Auto-DM or first reply with bridge on | `growth_leads` with Instagram source |
| **6.4.T2** | Growth Inbox Instagram filter | Lead shows campaign + handle |
| **6.4.T3** | Promote to CRM | Opportunity + activity cites campaign |
| **6.4.T4** | Tag contact `interested` + filter | Tag persists |
| **6.4.T5** | Follow-up 15m, no reply | One follow-up send; log `follow_up` |
| **6.4.T6** | Reply before follow-up | Follow-up `skipped` / `replied` |
| **6.4.T7** | CRM timeline | Promote + optional link-click note |

## Sign-off

- **2026-12-14:** Phases **6.3** and **6.4** marked complete with operator on production paths (inbox, promote, tags, follow-up). Local regression: `npm run integrations:instagram:smoke` (6.1+6.2 paths).
- Progress log updated in [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md).