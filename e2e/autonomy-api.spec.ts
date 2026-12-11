import { test, expect } from "@playwright/test";
import { buildAdminSessionCookie, hasE2eDatabase } from "./helpers/admin-session";

test.describe("Autonomy APIs", () => {
  test.skip(!hasE2eDatabase(), "Set DATABASE_URL for integration e2e");

  const headers = () => ({
    Cookie: buildAdminSessionCookie(),
    "Content-Type": "application/json",
  });

  test("company pulse returns headline and counts", async ({ request }) => {
    const res = await request.get("/api/admin/ops/pulse", { headers: headers() });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as {
      headline?: string;
      pendingApprovals?: number;
      followUpsDue?: number;
    };
    expect(typeof json.headline).toBe("string");
    expect(json.headline!.length).toBeGreaterThan(5);
    expect(typeof json.pendingApprovals).toBe("number");
    expect(typeof json.followUpsDue).toBe("number");
  });

  test("integrations status lists services", async ({ request }) => {
    const res = await request.get("/api/admin/integrations/status", {
      headers: headers(),
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { services?: unknown[] };
    expect(Array.isArray(json.services)).toBe(true);
  });

  test("marc integration_status intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "check integrations" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(/Integrations|integration/i);
  });

  test("marc pipeline intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "How's the pipeline?" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(/Pipeline|opportunit|empty/i);
  });

  test("marc list_tools intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "what can you do" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toContain("I can use these");
  });

  test("marc instagram_status intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "instagram delivery status" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(/Instagram|Not connected/i);
  });

  test("marc inbox_triage intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "what needs triage" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(/Growth triage|Growth inbox is clear/i);
  });

  test("marc ingest_summary intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "what came from Huginn recently" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(/Huginn|ingest|No recent events/i);
  });

  test("marc work_plan intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "What should I work on today?" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(/Today's brief|brief/i);
    expect(json.text).toMatch(/Suggested order/i);
  });

  test("marc status intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "what's waiting?" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text?.length).toBeGreaterThan(10);
  });

  test("marc revenue_status intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "revenue status" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(/Revenue|payment link|agreement/i);
  });

  test("marc agency_journey intent", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "how's the agency journey" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(/Agency journey|Reach|Delivery/i);
  });

  test("marc promote_crm intent (batch)", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "promote top 3 to CRM" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string };
    expect(json.text).toMatch(
      /Promoted|couldn't find a triage lead|Nothing was promoted|Open \/admin\/crm/i,
    );
    expect(json.text).not.toMatch(/Pipeline count|^\*Pipeline/i);
  });

  test("marc promote_crm with draft follow-up envelope", async ({ request }) => {
    const res = await request.post("/api/admin/marc", {
      headers: headers(),
      data: { text: "promote the top fit to CRM and draft outreach" },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { text?: string; follow?: string | null };
    expect(json.text).toMatch(/Drafting outreach|couldn't find a triage lead/i);
    if (json.follow) {
      expect(json.follow).toMatch(/Drafted|couldn't draft outreach|already drafted/i);
    }
  });
});