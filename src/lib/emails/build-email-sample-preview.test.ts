import { describe, expect, it } from "vitest";
import { buildEmailSamplePreview } from "@/lib/emails/build-email-sample-preview";

describe("buildEmailSamplePreview", () => {
  it("renders agency attention and OTP samples without SMTP", async () => {
    const attention = await buildEmailSamplePreview("agency-attention");
    expect(attention.html).toContain("Stackwise");
    expect(attention.html).toContain("apple-touch-icon.png");

    const otp = await buildEmailSamplePreview("login-otp");
    expect(otp.subject).toContain("847291");
    expect(otp.html).toContain("847291");
  });
});