import { afterEach, describe, expect, it } from "vitest";
import { firecrawlApiBase } from "@/lib/integrations/firecrawl-client";

const originalNodeEnv = process.env.NODE_ENV;
const originalBase = process.env.FIRECRAWL_API_BASE;

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
  if (originalBase === undefined) delete process.env.FIRECRAWL_API_BASE;
  else process.env.FIRECRAWL_API_BASE = originalBase;
});

describe("firecrawlApiBase", () => {
  it("points local runs at the Docker stack", () => {
    process.env.NODE_ENV = "development";
    delete process.env.FIRECRAWL_API_BASE;
    expect(firecrawlApiBase()).toBe("http://localhost:3002");

    process.env.FIRECRAWL_API_BASE = "http://127.0.0.1:3002/";
    expect(firecrawlApiBase()).toBe("http://127.0.0.1:3002");
  });

  it("does not invent a localhost URL in production", () => {
    process.env.NODE_ENV = "production";
    delete process.env.FIRECRAWL_API_BASE;
    expect(firecrawlApiBase()).toBe("");
  });
});
