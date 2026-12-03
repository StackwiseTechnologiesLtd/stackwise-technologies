import { describe, expect, it } from "vitest";
import { mergePortalGrants } from "@/lib/admin/members-directory";

describe("mergePortalGrants", () => {
  it("merges instagram and calendar grants by email", () => {
    const rows = mergePortalGrants(
      [
        {
          id: "ig-1",
          email: "a@test.com",
          label: "Alex",
          instagramAccountId: null,
          createdAt: "",
          createdBy: null,
        },
      ],
      [
        {
          id: "cal-1",
          email: "b@test.com",
          label: "Bee",
          createdAt: "",
          createdBy: null,
        },
        {
          id: "cal-2",
          email: "a@test.com",
          label: null,
          createdAt: "",
          createdBy: null,
        },
      ],
    );
    expect(rows).toHaveLength(2);
    const both = rows.find((r) => r.email === "a@test.com");
    expect(both?.instagram?.grantId).toBe("ig-1");
    expect(both?.contentCalendar?.grantId).toBe("cal-2");
    expect(both?.label).toBe("Alex");
  });
});