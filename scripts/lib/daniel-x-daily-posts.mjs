/**
 * X.com post templates for Daniel — one slot per day, shorter than LinkedIn.
 * Filled with rotating themes in content-calendar-plan-daniel-x-daily.mjs
 */

/** @type {Array<{ slug: string; template: string; cta: string }>} */
export const danielXDailyTemplates = [
  {
    slug: "Angle — contrarian take",
    template: `Hot take on {{theme}}:

The failure mode isn’t the model — it’s skipping the boring layer (validate args, confirm side effects, log handoffs).

I’m shipping that pattern on client work this week. What’s your guardrail checklist?`,
    cta: "Reply with your stack — I read them.",
  },
  {
    slug: "Build in public micro-lesson",
    template: `Small lesson from the bench on {{theme}}:

• Constraint first
• One happy path in prod
• Measure before polish

Today’s build log is in the calendar if you want the longer version.`,
    cta: "Follow for the weekly deep dive on LinkedIn.",
  },
  {
    slug: "Question to the timeline",
    template: `Who’s actually solved {{theme}} in production (not a demo)?

Looking for: what broke, what you’d redo, and what you’d keep.

I’ll share our Stackwise notes in replies.`,
    cta: "Quote-tweet with a concrete war story.",
  },
  {
    slug: "Thread hook (single post)",
    template: `If you’re working on {{theme}}, save this:

1) Name the blast radius
2) Separate propose vs commit
3) Make failures user-visible

Long-form version ships Tue/Thu on LinkedIn.`,
    cta: "Bookmark — LinkedIn link in bio this week.",
  },
  {
    slug: "Agency / founder note",
    template: `Agency life: {{theme}} isn’t a feature request — it’s an ops problem.

We wired alerts + calendar digest so “go post” comes with *what* to post.

Boring systems beat heroics.`,
    cta: "DM “digest” if you want the checklist we use.",
  },
];

export function buildXScript(templateRow, theme) {
  return templateRow.template.replaceAll("{{theme}}", theme.hook).trim();
}