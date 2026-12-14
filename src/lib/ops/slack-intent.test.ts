import { describe, expect, it } from "vitest";
import { followUpCopy, followUpParentId } from "@/lib/growth/outreach-run";
import { toSlackMrkdwn } from "@/lib/ops/slack-mrkdwn";
import {
  classifyMarcIntent,
  pickApproval,
  slackOperatorIds,
} from "@/lib/ops/slack-intent";

describe("Marc intent", () => {
  it("treats a bare yes as approval unless he just asked about follow-ups", () => {
    expect(classifyMarcIntent("yes", "approval")).toEqual({
      type: "approve",
      target: "latest",
    });
    expect(classifyMarcIntent("go ahead", "followups")).toEqual({
      type: "send_followups",
    });
  });

  it("separates listing follow-ups from sending them", () => {
    expect(classifyMarcIntent("what follow-ups are due")).toEqual({
      type: "list_followups",
    });
    expect(classifyMarcIntent("send the follow-ups")).toEqual({
      type: "send_followups",
    });
    expect(classifyMarcIntent("let's send the follow ups")).toEqual({
      type: "send_followups",
    });
    expect(classifyMarcIntent("let's send the follow-ups")).toEqual({
      type: "send_followups",
    });
    expect(classifyMarcIntent("let's send the follow ups", "approval")).toEqual({
      type: "send_followups",
    });
    expect(classifyMarcIntent("approve the follow-ups")).toEqual({
      type: "send_followups",
    });
    expect(classifyMarcIntent("don't send the follow-ups")).toEqual({
      type: "deny",
      target: "latest",
    });
  });

  it("names the agreement or the outreach batch", () => {
    expect(classifyMarcIntent("approve the agreement")).toEqual({
      type: "approve",
      target: "contract_send",
    });
    expect(classifyMarcIntent("don't send the outreach")).toEqual({
      type: "deny",
      target: "outreach_send",
    });
  });

  it("lists tools separately from checking whether they are connected", () => {
    expect(classifyMarcIntent("what can you do")).toEqual({ type: "list_tools" });
    expect(classifyMarcIntent("check integrations")).toEqual({ type: "integration_status" });
    expect(classifyMarcIntent("how's the pipeline")).toEqual({ type: "pipeline" });
    expect(classifyMarcIntent("What should I work on today?")).toEqual({
      type: "work_plan",
    });
    expect(classifyMarcIntent("what came from Huginn recently")).toEqual({
      type: "ingest_summary",
      source: "huginn",
    });
    expect(classifyMarcIntent("recent ingest log")).toEqual({
      type: "ingest_summary",
      source: "all",
    });
    expect(classifyMarcIntent("what needs triage")).toEqual({ type: "inbox_triage" });
    expect(classifyMarcIntent("instagram inbox")).toEqual({
      type: "instagram_inbox",
    });
    expect(classifyMarcIntent("instagram delivery status")).toEqual({
      type: "instagram_status",
    });
    expect(classifyMarcIntent("linkedin inbox")).toEqual({ type: "linkedin_inbox" });
    expect(classifyMarcIntent("sync linkedin inbox")).toEqual({ type: "linkedin_sync" });
    expect(classifyMarcIntent("linkedin status")).toEqual({ type: "linkedin_status" });
    expect(classifyMarcIntent("draft linkedin reply to Acme")).toEqual({
      type: "linkedin_draft",
      hint: "acme",
      revision: null,
    });
    expect(classifyMarcIntent("queue linkedin reply for approval")).toEqual({
      type: "linkedin_queue",
    });
    expect(classifyMarcIntent("make it shorter", "linkedin_reply")).toEqual({
      type: "linkedin_draft",
      hint: "",
      revision: "make it shorter",
    });
    expect(classifyMarcIntent("approve the linkedin reply")).toEqual({
      type: "approve",
      target: "linkedin_reply",
    });
    expect(classifyMarcIntent("outreach stats")).toEqual({ type: "outreach_funnel" });
    expect(classifyMarcIntent("cal.com status")).toEqual({ type: "calcom_status" });
    expect(classifyMarcIntent("next slots")).toEqual({ type: "calcom_slots" });
    expect(classifyMarcIntent("save focus to fixed builds")).toEqual({
      type: "operator_context",
      action: "patch",
      patch: { focus: "fixed builds" },
    });
    expect(classifyMarcIntent("promote the top fit to CRM")).toEqual({
      type: "promote_crm",
      hint: "top",
      count: 1,
      draftOutreach: false,
    });
    expect(classifyMarcIntent("promote top 3 to CRM")).toEqual({
      type: "promote_crm",
      hint: "top",
      count: 3,
      draftOutreach: false,
    });
    expect(classifyMarcIntent("promote the top fit to CRM and draft outreach")).toEqual({
      type: "promote_crm",
      hint: "top",
      count: 1,
      draftOutreach: true,
    });
    expect(classifyMarcIntent("how's the agency journey")).toEqual({ type: "agency_journey" });
    expect(classifyMarcIntent("delivery status")).toEqual({ type: "delivery_status" });
    expect(classifyMarcIntent("revenue status")).toEqual({ type: "revenue_status" });
    expect(classifyMarcIntent("open invoices")).toEqual({ type: "revenue_status" });
    expect(classifyMarcIntent("move Acme to booked")).toEqual({
      type: "move_stage",
      hint: "Acme",
      stage: "booked",
    });
    expect(classifyMarcIntent("complete next milestone for Acme")).toEqual({
      type: "complete_milestone",
      hint: "Acme",
    });
  });

  it("starts outreach only when asked to run it", () => {
    expect(classifyMarcIntent("run outreach")).toEqual({ type: "run_outreach" });
    expect(classifyMarcIntent("how's outreach going")).toEqual({ type: "chat" });
  });

  it("picks the matching pending send", () => {
    const pending = [
      { kind: "outreach_send", title: "batch" },
      { kind: "contract_send", title: "agreement" },
    ];
    expect(pickApproval(pending, "latest")?.title).toBe("batch");
    expect(pickApproval(pending, "contract_send")?.title).toBe("agreement");
    expect(
      pickApproval(
        [...pending, { kind: "linkedin_reply", title: "dm" }],
        "linkedin_reply",
      )?.title,
    ).toBe("dm");
    expect(pickApproval([], "latest")).toBeNull();
  });

  it("reads Slack operator ids", () => {
    expect(slackOperatorIds("U0123456789, nope, UABCDEFGH")).toEqual([
      "U0123456789",
      "UABCDEFGH",
    ]);
  });
});

describe("Slack formatting and follow-up copy", () => {
  it("turns markdown bold into Slack mrkdwn", () => {
    expect(toSlackMrkdwn("**Sent** the note")).toBe("*Sent* the note");
  });

  it("writes a short bump, not a resend of the original pitch", () => {
    const copy = followUpCopy("Ada Lovelace", "Re: a site for the shop");
    expect(copy.subject).toBe("Re: a site for the shop");
    expect(copy.body).toContain("Ada");
    expect(copy.body.toLowerCase()).not.toContain("stackwise builds");
    expect(followUpParentId("follow-up of 11111111-1111-4111-8111-111111111111")).toBe(
      "11111111-1111-4111-8111-111111111111",
    );
    expect(followUpParentId("follow-up sent 2026-12-10")).toBeNull();
  });
});
