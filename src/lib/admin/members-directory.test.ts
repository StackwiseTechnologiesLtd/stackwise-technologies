import { describe, expect, it } from "vitest";
import { mergePortalMembers } from "@/lib/admin/members-directory";
import { PORTAL_SCOPE_CONTENT_CALENDAR, PORTAL_SCOPE_INSTAGRAM } from "@/lib/admin/portal-scopes";

describe("mergePortalMembers", () => {
  it("merges scope grants with legacy instagram and calendar rows", () => {
    const rows = mergePortalMembers({
      scopeGrants: [
        {
          email: "a@test.com",
          label: "Alex",
          avatarGender: "feminine",
          scopes: [PORTAL_SCOPE_INSTAGRAM, "agency.projects" as const],
          instagramAccountId: null,
          createdAt: "",
          updatedAt: "",
          createdBy: null,
        },
      ],
      instagramGrants: [
        {
          id: "ig-1",
          email: "b@test.com",
          label: null,
          instagramAccountId: null,
          createdAt: "",
          createdBy: null,
        },
      ],
      calendarGrants: [
        {
          id: "cal-1",
          email: "c@test.com",
          label: "Cal",
          createdAt: "",
          createdBy: null,
        },
      ],
    });
    expect(rows).toHaveLength(3);
    const alex = rows.find((r) => r.email === "a@test.com");
    expect(alex?.scopes).toContain(PORTAL_SCOPE_INSTAGRAM);
    expect(alex?.scopes).toContain("agency.projects");
    const bee = rows.find((r) => r.email === "b@test.com");
    expect(bee?.scopes).toContain(PORTAL_SCOPE_INSTAGRAM);
    const cal = rows.find((r) => r.email === "c@test.com");
    expect(cal?.scopes).toContain(PORTAL_SCOPE_CONTENT_CALENDAR);
  });
});