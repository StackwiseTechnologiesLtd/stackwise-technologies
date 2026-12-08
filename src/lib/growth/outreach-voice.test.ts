import { describe, expect, it } from "vitest";
import { asCompanyVoice, chooseOutreachVoice, outreachAddressee } from "@/lib/growth/outreach-voice";

describe("chooseOutreachVoice", () => {
  it("writes as Teddy when one person is asking to stay involved", () => {
    expect(
      chooseOutreachVoice({
        companyName: "Boldwise",
        authorName: "Alex",
        bodyText: "Send me a note, or book a conversation. You'd value someone staying involved.",
      }),
    ).toBe("teddy");
  });

  it("writes as the company when a team would hire a contractor", () => {
    expect(
      chooseOutreachVoice({
        companyName: "3dfuzion",
        bodyText: "Our Technical support team will get back to you shortly.",
      }),
    ).toBe("company");
  });

  it("writes as the company for a business system, not a person", () => {
    expect(
      chooseOutreachVoice({
        bodyText: "Compare the 12 best online booking systems for small businesses.",
      }),
    ).toBe("company");
  });

  it("prefers the company when a team page also says send me", () => {
    expect(
      chooseOutreachVoice({
        bodyText: "Send me a note. Our support team handles new projects.",
      }),
    ).toBe("company");
  });
});

describe("asCompanyVoice", () => {
  it("speaks as the company", () => {
    expect(asCompanyVoice("I noticed the form drops people.")).toBe(
      "We noticed the form drops people.\n\nStackwise Technologies",
    );
  });
});

describe("outreachAddressee", () => {
  it("keeps a person's name", () => {
    expect(outreachAddressee("Alex", "Boldwise")).toBe("Alex");
  });

  it("uses the company for a role inbox or a headline", () => {
    expect(outreachAddressee("Info", "3dfuzion")).toBe("3dfuzion");
    expect(outreachAddressee("Support", "Pembee")).toBe("Pembee");
    expect(
      outreachAddressee("Website Leads Dropped After Redesign? Diagnose the Cause", "Mol-tech"),
    ).toBe("Mol-tech");
  });
});
