import { describe, expect, it } from "vitest";
import {
  marcThreadPreview,
  mergeMarcThreadCatalog,
  MARC_CHAT_STARTS,
  upsertMarcThread,
  type MarcThread,
} from "./marc-home-threads";

describe("marc-home-threads", () => {
  it("merges saved threads with default starters and sorts favorites first", () => {
    const saved: MarcThread[] = [
      {
        id: "a",
        title: "Custom thread",
        turns: [{ role: "you", text: "Hi" }],
        asked: null,
        favorite: false,
      },
      {
        id: "b",
        title: STARTER_FAVORITE,
        turns: [],
        asked: null,
        favorite: true,
      },
    ];
    const catalog = mergeMarcThreadCatalog(saved);
    expect(catalog.some((row) => row.title === "Custom thread")).toBe(true);
    for (const title of MARC_CHAT_STARTS) {
      expect(catalog.some((row) => row.title === title)).toBe(true);
    }
    const favIndex = catalog.findIndex((row) => row.title === STARTER_FAVORITE);
    const customIndex = catalog.findIndex((row) => row.title === "Custom thread");
    expect(favIndex).toBeLessThan(customIndex);
  });

  it("upserts by id and caps list length", () => {
    const base = Array.from({ length: 50 }, (_, index) => ({
      id: `t-${index}`,
      title: `Thread ${index}`,
      turns: [],
      asked: null,
    })) satisfies MarcThread[];
    const next = upsertMarcThread(base, {
      id: "t-49",
      title: "Thread 49 updated",
      turns: [{ role: "marc", text: "Done" }],
      asked: null,
    });
    expect(next).toHaveLength(48);
    expect(next[0]?.title).toBe("Thread 49 updated");
    expect(next[0]?.turns[0]?.text).toBe("Done");
  });

  it("preview prefers last Marc line", () => {
    const thread: MarcThread = {
      id: "x",
      title: "Test",
      turns: [
        { role: "you", text: "Question" },
        { role: "marc", text: "Short reply\nSecond line" },
      ],
      asked: null,
    };
    expect(marcThreadPreview(thread)).toBe("Short reply");
  });
});

const STARTER_FAVORITE = MARC_CHAT_STARTS[0] ?? "Find companies whose enquiry form drops people";