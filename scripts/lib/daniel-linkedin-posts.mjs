/**
 * Personal LinkedIn scripts for Daniel "Teddy" Tshikomba.
 * Voice rules: docs/engineering/DANIEL_LINKEDIN_CONTENT_BRIEF.md
 * CMND = portfolio context only; posts sell Daniel for agent / tool-calling hire.
 */

/** @type {Array<{ slug: string; audience: string; angle: string; script: string; notes: string }>} */
export const danielLinkedInPosts = [
  {
    slug: "Tool calling — dangerous tools + handover",
    audience: "Primary: AI hiring / recruiters",
    angle: "1 — blast radius (kickoff)",
    script: `If you’re hiring for agents with real side effects, the interview question I care about is: where do you split propose from commit?

I shipped that on a production TypeScript agent stack: outbound email marked dangerous, execution blocked until the chat loop sets tool.confirmed, plus handoverToHumanOperator when automation should stop.

Same registry philosophy on Gmail connectors—send/list/search/MIME—not treating “function call” as “already sent.”

Classify tools by blast radius. Validate in getFunctionToRun. Don’t hit APIs on the first JSON blob from the model.

Phi was the UI version of the same bug—don’t collapse “recording” and “mirrored” into one badge.

I’m looking for teams building customer-facing agents who want someone on tool contracts and connectors, not slide-deck “agentic workflows.”`,
    notes: "cmnd-ai-api built-in dangerous + handover. Hire-me opener.",
  },
  {
    slug: "Tool calling — validate before execute",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — agentic pattern (validation routing)",
    script: `The first time our agent “called Gmail,” the model returned JSON that looked fine and still couldn’t send.

I own the boring layer: resolve tool by name, branch on functionType—backend tools through Yup with conversation + prior calls; UI tools through JSON schema. Failed validation goes back as a correction the model can see, not a silent 500.

That’s orchestration: routing, retries via context, separate paths for “show a chart” vs “hit an API.”

I iterated Gmail send/list/search until multi-recipient and MIME edge cases behaved inside the same loop.

If you evaluate agent engineers, ask how they validate args before side effects—not which model they default to. That’s the work I want more of.`,
    notes: "getFunctionToRun.ts. De-emphasize employer brand.",
  },
  {
    slug: "Messaging agents — webhook verify first",
    audience: "Primary: AI hiring / recruiters",
    angle: "1 — design decision (trust boundary)",
    script: `Shipping WhatsApp tools for agents, the easy part is sendMessage to Graph API.

What breaks production is inbound: you must verify Meta’s signature on the raw body before any trigger runs LLM logic—HMAC sha256, timing-safe compare on the header.

Agents want instant replies; security wants “prove this is Meta first.” Skip verification and your bot is an open endpoint with a brand on it.

I shipped inbound + outbound on one TypeScript monolith—the same place we gate Gmail with tool.confirmed.

I’m open to roles where messaging agents are production, not demos: signatures, Graph errors, and where confirmation sits in the loop.

If that’s your stack, I can walk through the tradeoffs we shipped under load.`,
    notes: "WhatsApp piece + verify. Portfolio, not product pitch.",
  },
  {
    slug: "Tool calling — propose vs commit",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — plan vs commit",
    script: `When I wired Gmail into a production chat loop, the bug wasn’t OAuth—it was treating a model-chosen function call as ready to run.

The fix: no execution without tool.confirmed; the user or UI confirms, or the model is pushed to reconsider tools and context. getFunctionToRun validates backend tools with Yup plus history; UI tools with schema—failures return as corrections.

Tradeoff: more round-trips. Cheaper than an email blast from a hallucinated to field.

That discipline is what I sell: plan in the LLM, commit only after validation and confirmation.

I’m actively looking for agent orchestration roles—happy to compare notes if your stack still auto-runs tools on the first JSON blob.`,
    notes: "confirmed gate. Direct hire CTA.",
  },
  {
    slug: "Agent UX — UI tools vs backend tools",
    audience: "Primary: hiring; secondary: operators",
    angle: "4 — UI vs backend FunctionType",
    script: `Not every agent tool should hit an API. Some should render UI—forms from JSON Schema, maps, charts—so a human can see state before the next backend step.

I built that split: FunctionType.UI vs backend memory/search/email, different validation paths, dangerous flags on anything that actually sends.

Hackathon demos and healthcare-style flows needed the agent to show structured data, not narrate it. WhatsApp bots in prod need the same: surface in UI, act only on confirmed backend tools.

I ship that layer in TypeScript—Activepieces-shaped connectors, chat wiring—not decks about “8 agent steps.”

Looking for teams that treat agent UI and tool registry as engineering work, not an afterthought to prompting.`,
    notes: "Healthcare demo era. Less CMND naming.",
  },
  {
    slug: "Multi-tenant agents — workspace scoping",
    audience: "Primary: AI hiring / recruiters",
    angle: "1 — org/workspace scoping",
    script: `Agent graphs don’t care about tenancy. Your API must—or one team’s connector leaks into another’s.

I worked workspace APIs: fetch by user and org, access lists, refresh logic, triggers scoped with workspaceId so automation isn’t only org-wide.

That’s orchestration plumbing: where tool catalogs are filtered, where webhooks resolve context, where OAuth tokens attach to the right record.

I’m a full-stack engineer on that stack—connectors plus boundaries—not an “LLM wrapper” line on a CV.

If your platform multi-tenants agent tools, I’d compare how you scope credentials per workspace. I’m available for similar work.`,
    notes: "Workspace commits. Hire framing.",
  },
  {
    slug: "Phi — mirrored vs presenting (PR 268)",
    audience: "Primary: AI hiring / recruiters",
    angle: "2 — OSS; split capture state",
    script: `On a Google Meet in Phi split view, I could share a tab and still not know which pixels the room actually saw.

Chromium already splits capture: mic/camera vs present vs isBeingMirrored. Our tab UI didn’t.

PR #268 on phibrowser/phibrowser-mac (issue #259) wired those apart—isCapturingMedia for A/V only, isPresentingScreenShare and isBeingSharedRemotely on their own, yellow outline on the mirrored sidebar row and ScreenShareMirroredBorderOverlayView on the web content.

Split view was the catch: highlighting “recording” on the wrong pane is worse than no highlight.

Tests (TabCaptureBadgeSignalTests), Reduce Motion, fullscreen hide on HTML5 video.

If you hire people to ship agent UIs—or any UI where backend state is finer than one badge—I’d compare notes on how you expose it.`,
    notes: "Already posted a longer variant on LinkedIn — tighten or use as republish.",
  },
  {
    slug: "One boolean lying (Phi + agents)",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — cross-project pattern",
    script: `In Phi I split isBeingMirrored from “recording.” On agent products I split backend tool validation from UI tools and mark outbound email dangerous.

Different domains; same bug class—one boolean that lies to the operator.

Meet users need to know which tab is mirrored. Agent operators need to know whether a tool already committed, not whether the model sounded confident.

When I review agent or browser UI, I look for collapsed state that makes recovery harder than the happy path.

Open source let me fix Phi without a vendor queue. Founding-team pace let me fix confirmations before customer-visible sends.

If your team ships agents plus client-facing UI, I’m useful on that seam—not only on prompts. Open to full-time agent/tooling roles.`,
    notes: "Bridge post; pin candidate.",
  },
  {
    slug: "Construct AI — INSIGHTER mentoring",
    audience: "Primary: AI hiring / recruiters",
    angle: "6 — hackathon coaching",
    script: `At the Construct AI Hackathon in İskele I mentored the team that won grand prize with INSIGHTER—property-market analysis under live demo time, not a slide-deck agent.

Noor Ul Zain, Talal Shafei, and Joseph Adepoju had ambition and a tight deadline; they didn’t have unlimited graph complexity.

The line I held: one user-visible bottleneck per demo path—enough backend tools to show insight, not every integration on the canvas.

They built; I cut scope so failures were recoverable on stage—the same mindset as tool.confirmed and dangerous sends in production agent stacks.

If you hire for agent systems plus coaching juniors under pressure, that weekend is as relevant as my Phi PR.

Confirm hackathon year in notes before publish.`,
    notes: "FACT CHECK: year (2024 vs 2025). CMND only in notes if needed.",
  },
  {
    slug: "Looial — Nairobi counter, no app",
    audience: "Secondary: African SMB; hiring (founder)",
    angle: "8 — M-Pesa-era checkout",
    script: `I’m in Nairobi until mid-December shipping Looial—loyalty through WhatsApp and Apple/Google Wallet, no customer app, no extra hardware.

Day job muscle: production agents, WhatsApp webhooks, wallet flows. Side project constraint: signup finishes before the next person leans in.

Pilots are live with merchants here. I care less about “AI loyalty” headlines than whether staff can recognize someone in one motion on a busy afternoon.

If you run checkout-heavy SMBs in East Africa and you’ve killed an app-only programme, tell me what broke at the counter—I’ll say honestly if chat plus pass fits.

I’m also open to agent-engineering roles remote or hybrid while I finish this travel window.`,
    notes: "Update ‘until mid-December’ when travel changes.",
  },
  {
    slug: "Solo founder vs agent founding team",
    audience: "Primary: AI hiring / recruiters",
    angle: "7 — solo vs team",
    script: `I’ve done both: founding-team agent work—chat loop, tool.confirmed, dozens of connectors including WhatsApp—and solo product in Nairobi (Looial, no customer app).

Same muscle, different constraint.

Agent stacks punish you when tools run too early. A coffee shop punishes you when signup takes longer than the person behind your customer.

Teams force clear interfaces. Solo forces one person to own product, counter, and webhook bugs.

I’m looking for roles where production agent orchestration is the job description—not a feature bullet on someone else’s platform pitch.`,
    notes: "Career narrative, not CMND ad.",
  },
  {
    slug: "Orchestration — partial failure retries",
    audience: "Primary: AI hiring / recruiters",
    angle: "1 — checkpoint mindset",
    script: `Multi-step agent runs used to fail as one big red block.

The constraint: early tool calls aren’t always safe to repeat. A flaky step in the middle meant restarting from the top—or guessing what had already hit the outside world.

What I push for: checkpoint after each successful tool response, retry only the failing node, show that state in the run view—not a generic error string.

Human approval stays ahead of side-effecting tools—messages, writes, anything a merchant would notice.

Tradeoff: more persisted state and a busier timeline. Worth it because production orchestration is graded on recovery, not demo happy paths.

I want work on agentic workflows with real side effects—retry boundaries and approval gates are where I add value.`,
    notes: "Conceptual; align with what shipped.",
  },
  {
    slug: "Connectors — Gmail MIME edge cases",
    audience: "Primary: AI hiring / recruiters",
    angle: "2 — integration bug",
    script: `Gmail “send” looked done until someone tried the boring case: multiple recipients and an attachment in one agent turn.

The model produced valid-looking args. MailComposer still built a MIME draft that failed silently or addressed the wrong thread when cc/bcc and base64 attachments overlapped.

I fixed send/list/search in the Activepieces Gmail piece and threaded it through the same chat loop as tool.confirmed—not a one-off script.

Agents don’t fail on happy-path demos; they fail on the second cc with a PDF.

That’s why I care about connector code as much as prompts—tool calling is the product surface I want to own on your team.

Ask candidates who owns email MIME edge cases, not who picked the embedding model.`,
    notes: "Commits: bb52addd, 11f55fc0, 5887a4d0.",
  },
  {
    slug: "Looial — cashier problem (verify vs first use)",
    audience: "Secondary: SMB; hiring",
    angle: "5 — verification vs production",
    script: `Between “it works in verification” and the first busy hour at a counter, most loyalty products die.

I’m building Looial for that gap: WhatsApp they already open, wallet pass staff can scan, no install sermon at checkout.

Verification rewards clean demos—one phone, quiet shop, patient tester.

Production rewards one motion while three people wait, when mobile data hiccups, when the cashier is new.

Engineering choices I care about: signup in the chat they already use, staff UI that doesn’t need a manual, webhooks that don’t block the line on retries.

I’m in Nairobi with pilots until mid-December watching that transition, not chasing feature parity with app-first programmes.

Parallel track: I’m interviewing for agent/tooling engineering—this post is the SMB side of the same builder.`,
    notes: "Angle 5. No invented merchant metrics.",
  },
  {
    slug: "Hire — connectors are the agent API",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — Activepieces as tool surface",
    script: `Models are interchangeable. What sticks in production is which tools your graph can call without lying about state.

I spent years in cmnd-ai-api-style work: Activepieces community pieces—WhatsApp, Gmail depth, Trello, calendar, docs—the same registry the runtime exposes to agents.

Adding a piece isn’t marketing. It’s schema, auth, error shapes, and tests so validation runs before a customer sees a send.

When the catalog grew, refactoring imports was tedious—but the alternative is agents that reference tools that don’t load in some tenants.

If your hiring bar is “prompt engineer,” we’ll talk past each other. If it’s “who extends and hardens tool calling,” that’s my résumé—TypeScript, webhooks, multi-tenant connectors.

Open to conversations for senior IC / founding engineer on agent infrastructure.`,
    notes: "WhatsApp 8690b76b; index refactor. Explicit hire CTA.",
  },
  {
    slug: "Triggers — YouTube dedupe",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — polling + state",
    script: `YouTube agents fail in boring ways: the “new video” trigger fires twice for one upload, and your graph spam comments or Slack posts.

I refactored a new-video trigger around deduplication—polling + store keys, not hope—plus actions for search, playlists, captions, upload.

RSS and feed shapes shift; agents only see “run again.” Orchestration needs idempotent triggers the same way it needs confirmed sends.

That’s the work I like: connector-level state, not prettier prompts.

I’m looking for teams who treat triggers and side effects as engineering ownership. Happy to walk through dedupe patterns I shipped.`,
    notes: "73bc1ebe new-video dedupe.",
  },
  {
    slug: "Scheduling tools — Calendly for agents",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — scheduling actions",
    script: `An agent that “schedules a meeting” without tools is a polite hallucination.

I added Calendly actions and triggers—event types, invitees, scheduling links, availability—so graphs book from real APIs, not invented URLs.

Calendly tokens are scope-sensitive; a demo token can read but not book. Each action documents what it needs; failures surface as tool errors the model can replan.

Revenue and support agents that book time need the same discipline as email: validate args, confirm when it’s outbound, dedupe inbound triggers.

I ship those connectors in TypeScript on the same registry as messaging tools.

If you’re hiring for agents that actually move calendar state—not chat-only copilots—I’ve done that integration work.`,
    notes: "aa353c30 Calendly piece.",
  },
  {
    slug: "Calendar — polling and quotas",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — triggers",
    script: `Google Calendar triggers are deceptively hard: “event created” isn’t one webhook shape for every tenant.

I worked Calendar actions and triggers—create, get, cancel, search—with polling where push isn’t reliable.

Agent graphs want instant reaction; Google gives quotas, sync tokens, and partial failures. The connector owns backoff and dedupe, not the LLM.

That split is the orchestration story: models propose; infrastructure remembers what already fired.

Calendar integrations are a good interview for agent backends—errors are messy, users notice immediately.

I want more roles where that boring infrastructure is valued.`,
    notes: "70ccf685 Calendar; ddf596ae polling.",
  },
  {
    slug: "Notion — resolve before execute",
    audience: "Primary: AI hiring / recruiters",
    angle: "2 — integration gotcha",
    script: `Notion agents break when the model cites a pretty page title but the API wants an ID.

I shipped resolver logic and clearer errors on comments and updates—tool calls fail with something the graph can correct, not a generic 404.

Users speak in titles; Notion speaks in UUIDs. The fix isn’t “smarter prompt,” it’s resolver logic at the connector—same class as pushing validation errors back into context.

Knowledge agents need read paths that survive messy inputs—search then act.

I extend Activepieces-style Notion tools with that mindset. Hiring signal: I’ve debugged entity resolution in production agent stacks, not only RAG slides.`,
    notes: "d3610ffd Notion page ID.",
  },
  {
    slug: "Docs/Sheets — small verbs for agents",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — document automation",
    script: `“Update the doc” sounds like one step. In practice it’s insert text, batchUpdate ranges, Sheets row appends, and auth that expires mid-run.

I shipped Google Docs and Sheets integrations so agents manipulate documents through explicit actions—not copy-paste from chat.

A partial batchUpdate leaves the document worse than before the agent touched it. Tools need clear args, idempotent patterns where possible, and errors that map to user-meaningful chunks.

Enterprise agents need someone who wrote the Docs/Sheets tools, not who tuned temperature.

Founding-team pace meant I owned API glue while others owned model routing—and customers still saw “the agent edited my sheet.” That’s the IC work I’m seeking.`,
    notes: "Google docs/sheets commits May–Jun 2024.",
  },
  {
    slug: "Discord — ops agents",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — community ops agents",
    script: `Community agents need Discord tools that match how moderators think: roles, channels, bans, sends—not one generic HTTP wrapper.

I added Discord actions and a new-member trigger—create channel, guild roles, ban/remove ban, bot send—alongside triggers that start graphs on real server events.

Rate limits and permission errors are user-visible instantly. Each action maps to API shapes with clear props; failures belong in tool results the orchestrator can branch on.

Same validation path as email and WhatsApp—another channel where tool calling is the product.

If you’re building agents that moderate or notify in Discord, I’ve extended production connectors there and I’m open to similar greenfield work.`,
    notes: "ff67ca27 Discord piece.",
  },
  {
    slug: "Trello — read before write",
    audience: "Primary: AI hiring / recruiters",
    angle: "2 — design decision",
    script: `My first Trello tools were create-heavy—cards, lists, comments. Agent demos kept duplicating cards because the model never listed boards first.

I added list-boards and list-cards so graphs could read state before write—a small API surface change, a large reduction in messy boards.

Agents default to action verbs; product needs guardrail verbs. Expose safe reads, mark writes higher risk, confirmations in front of dangerous ones.

Same pattern on Gmail and WhatsApp—know what’s true before you send.

If you evaluate agent engineers, ask whether they’ve shipped read tools, not only “create” wrappers. That’s the design instinct I bring.`,
    notes: "ee3bb170 Trello WIP.",
  },
  {
    slug: "Agent memory — schema, not prompt stuffing",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — state in agents",
    script: `Stateless agents forget; stateful agents without schema leak keys across turns.

I worked on built-in memory tools—set, get, remove—with Yup schemas and backend FunctionType so the model persists conversation-scoped facts without ad-hoc prompt stuffing.

Memory keys must parse consistently (we normalized MySQL JSON paths) or retries write garbage. Tools receive conversationId injection—don’t trust the LLM for identity.

That’s controlled recall across tool calls, not “agent with RAG” on a slide.

I worked that registry alongside UI tools—maps, charts, tables. If your hiring loop tests memory design, I can walk through what we shipped—not theory.`,
    notes: "built-in memory tools.",
  },
  {
    slug: "Omnichannel — WhatsApp as first-class surface",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — product wiring",
    script: `A messaging connector in git isn’t the same as WhatsApp as a first-class agent surface.

I updated chatbot types and conversation routing so WhatsApp sits beside other channels—not a bolt-on demo.

Inbound needs verified webhooks; outbound needs phone-number auth; support needs to know which channel shaped the thread. Product and API had to agree.

That’s full-stack agent work: Meta signatures, Graph errors, admin labels on threads—plus the send/template/interactive actions.

If you hire for omnichannel agents, ask who connected channel types end-to-end. That’s the wiring I did and want to do again.`,
    notes: "8adc1a33 chatbot types.",
  },
  {
    slug: "Activepieces — extend, don’t fork",
    audience: "Primary: AI hiring / recruiters",
    angle: "4 — OSS + platform",
    script: `I contribute to open-source Activepieces and ship extensions inside production agent catalogs—the same action/trigger model, loaded in a tool registry with validation before execute.

Upstream pieces drift; tenants expect Gmail, WhatsApp, Calendar, Notion to keep working after dependency bumps.

Work is import hygiene, auth docs in piece markdown, and error handling that survives agent retries—not rebranding someone else’s connector as “AI magic.”

Phi taught me to fix browser state in public. Activepieces taught me to keep connector contracts boring and versioned.

If your stack is agents on top of workflow tools, I’m a fit on the integration seam—available for contract or full-time.`,
    notes: "OSS + cmnd-ai-api community/. f9097c12 index refactor.",
  },
  {
    slug: "OSS habit — Phi + connector refactors",
    audience: "Primary: AI hiring / recruiters",
    angle: "7 — solo OSS habit",
    script: `Two repos, same habit: ship the unglamorous fix where the operator loses trust.

Phi: split mirrored vs presenting so Meet users aren’t lied to by one “recording” flag.

Agent stack: propose vs confirm on dangerous tools; verify Meta webhooks before triggers; dedupe YouTube polling fires.

Nobody shares screenshots of import refactors or HMAC checks—they share demos that only work on Wi‑Fi.

Hiring managers who’ve operated agents ask what happens on the second run or the duplicate webhook—not what model you picked.

I’m a full-stack engineer who defaults to that work. References: Phi PR 268; WhatsApp + Gmail tool paths in TypeScript on a founding-team agent product.

Open to agent infrastructure roles—remote-friendly.`,
    notes: "Bridge / pin alternate. CMND only as reference line.",
  },
  {
    slug: "Content systems — calendar + daily digest",
    audience: "Primary: founders / agency peers",
    angle: "8 — ops over motivation",
    script: `“Go post on LinkedIn” is useless advice.

What helped: a content calendar with scripts, creating vs due days, and a morning email that says publish today, work on today, and what’s coming.

X gets the same system—one short post per day plus harvest angles when the growth inbox has signal.

Boring? Yes. It beats staring at a blank composer at 9am.

If you’re building in public while running client delivery, system beats willpower.`,
    notes: "Dec 2026 re-enrich. Pairs with [daniel-x] daily plan + digest email.",
  },
  {
    slug: "Full-stack agents — one admin shell",
    audience: "Primary: AI hiring / recruiters",
    angle: "9 — architecture choice",
    script: `On Stackwise agency work I keep integrations inside one admin shell—CRM, content calendar, Instagram ops, growth inbox—same OTP, same DB, webhooks on the same Worker.

Not a pitch for another dashboard. A hiring signal: I ship full-stack agent-adjacent systems without iframe sprawl.

Huginn and job harvesters push into one ingest route. Operators don’t learn five logins to move a lead or answer a DM.

If you’re hiring engineers who’ve shipped admin + worker + DB together for ops-heavy AI products, that’s the shape of work I do—alongside pure agent orchestration roles.

Open to either lane; agent tool-calling remains the core story.`,
    notes: "Stackwise as portfolio, hire CTA.",
  },
];