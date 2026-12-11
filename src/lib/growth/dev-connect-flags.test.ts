import { afterEach, describe, expect, it } from "vitest";
import {
  isDevConnectRuntimeEnabled,
  isLocalConnectHost,
} from "@/lib/growth/dev-connect-flags";

describe("isDevConnectRuntimeEnabled", () => {
  const prev = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = prev;
    delete process.env.GROWTH_CONNECT_FORCE_LOCAL;
    delete process.env.GROWTH_CONNECT_USE_HOSTED_LOCAL;
  });

  it("enables embedded connect on localhost even in production NODE_ENV", () => {
    process.env.NODE_ENV = "production";
    const req = new Request("http://127.0.0.1:3000/admin/growth/linkedin");
    expect(isDevConnectRuntimeEnabled(req)).toBe(true);
  });

  it("recognizes local hosts", () => {
    expect(isLocalConnectHost("127.0.0.1")).toBe(true);
    expect(isLocalConnectHost("stackwisetechnologies.com")).toBe(false);
  });
});