/**
 * Rotating X themes + hooks for Daniel personal posts.
 * Refresh weekly; harvest signals in notes via plan script when DATABASE_URL is set.
 */

/** @type {Array<{ id: string; hook: string; tags: string[] }>} */
export const xDailyThemes = [
  { id: "agents-guardrails", hook: "AI agents + confirm-before-send guardrails", tags: ["ai", "engineering"] },
  { id: "cloudflare-edge", hook: "Shipping on Cloudflare Workers without a second dashboard", tags: ["cloudflare", "startup"] },
  { id: "oss-shipping", hook: "What broke when we wired OSS connectors to real users", tags: ["oss", "product"] },
  { id: "hiring-signals", hook: "Hiring: how to interview for agent side effects", tags: ["hiring", "ai"] },
  { id: "devtools", hook: "Dev tooling that survived a client deadline", tags: ["devtools", "agency"] },
  { id: "instagram-automation", hook: "Comment-to-DM without a second SaaS login", tags: ["meta", "automation"] },
  { id: "crm-in-repo", hook: "Why our CRM lives inside admin, not another tab", tags: ["crm", "founder"] },
  { id: "content-systems", hook: "Calendar + digest > motivational posting", tags: ["content", "systems"] },
  { id: "phi-lesson", hook: "Phi: mirrored vs presenting state (tiny UI, big trust)", tags: ["product", "ux"] },
  { id: "kenya-remote", hook: "Building global software from East Africa", tags: ["remote", "founder"] },
  { id: "integrations", hook: "Huginn + ingest fabric without iframe hell", tags: ["integrations", "engineering"] },
  { id: "security-webhooks", hook: "Webhook verification before agent logic runs", tags: ["security", "whatsapp"] },
  { id: "loom-content", hook: "Show the work: screen capture beats adjectives", tags: ["content", "b2b"] },
  { id: "stackwise-delivery", hook: "Agency ops: alerts before clients ping you", tags: ["agency", "ops"] },
];