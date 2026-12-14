import { describe, expect, it } from "vitest";
import { assembleMarcPieces } from "@/lib/ops/marc-pieces/assemble";
import { calComPiece } from "@/lib/ops/marc-pieces/community/cal-com";

describe("assembleMarcPieces", () => {
  it("piece actions override legacy ids", () => {
    const { definitions, runners } = assembleMarcPieces(
      [calComPiece],
      [
        {
          id: "calcom_status",
          name: "legacy",
          description: "legacy",
          category: "integrations",
          group: "calcom",
          gate: "reads",
          intents: ["calcom_status"],
          implementation: { module: "slack-ops", intent: "calcom_status" },
          parameters: [],
        },
      ],
      {
        calcom_status: async () => ({ text: "legacy", asked: null }),
      },
    );
    expect(definitions.some((row) => row.id === "calcom_status")).toBe(true);
    expect(runners.calcom_status).toBeTypeOf("function");
    expect(runners.calcom_slots).toBeTypeOf("function");
  });
});