import { afterEach, describe, expect, it } from "vitest";
import { resolveGrowthConnect, siteOrigin } from "@/lib/growth/connect-routing";

describe("siteOrigin", () => {
  const prev = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (prev === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prev;
  });

  it("uses request origin when localhost ports differ from NEXT_PUBLIC_SITE_URL", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3002";
    const req = new Request("http://localhost:3000/admin/growth/connect");
    expect(siteOrigin(req)).toBe("http://localhost:3000");
  });

  it("keeps configured production origin", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://stackwisetechnologies.com";
    const req = new Request("https://stackwisetechnologies.com/admin/growth/connect");
    expect(siteOrigin(req)).toBe("https://stackwisetechnologies.com");
  });
});

describe("resolveGrowthConnect", () => {
  const prevUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const prevNode = process.env.NODE_ENV;

  afterEach(() => {
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prevUrl;
    process.env.NODE_ENV = prevNode;
  });

  it("embeds dev viewer on the request port", async () => {
    process.env.NODE_ENV = "development";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3002";
    const { viewerBaseUrl, mode } = await resolveGrowthConnect(
      new Request("http://localhost:3000/api/admin/growth/connect/handshake", {
        method: "POST",
      }),
    );
    expect(mode).toBe("local");
    expect(viewerBaseUrl).toBe("http://localhost:3000/api/admin/growth/connect/dev");
  });
});