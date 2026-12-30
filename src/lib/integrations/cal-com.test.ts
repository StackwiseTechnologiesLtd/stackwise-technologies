import { describe, expect, it } from "vitest";
import { formatCalComSlotsForCopy } from "@/lib/integrations/cal-com";

describe("cal-com helpers", () => {
  it("formats slot hints", () => {
    expect(formatCalComSlotsForCopy(["Mon 1 Jan, 10:00"])).toContain("Next opening");
    expect(formatCalComSlotsForCopy(["a", "b", "c", "d"])).toContain("Next openings");
  });
});
import { afterEach, vi } from "vitest";
import { listCalComEventTypes } from "@/lib/integrations/cal-com";

describe("cal-com credentials store consumer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.CAL_COM_API_KEY;
  });

  it("uses the env fallback key when no store row exists", async () => {
    process.env.CAL_COM_API_KEY = "env_cal_key";
    const fetchMock = vi.fn(async () =>
      Response.json({
        status: "success",
        data: [
          {
            id: 1,
            title: "Discovery",
            slug: "discovery",
            lengthInMinutes: 30,
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const listed = await listCalComEventTypes();
    expect(Array.isArray(listed)).toBe(true);
    const headers = (fetchMock.mock.calls[0] as unknown[])[1] as {
      headers: Record<string, string>;
    };
    expect(headers.headers.Authorization).toBe("Bearer env_cal_key");
  });

  it("reports not configured when neither store nor env has a key", async () => {
    const listed = await listCalComEventTypes();
    expect(listed).toEqual({ error: "Cal.com API key not configured" });
  });
});
