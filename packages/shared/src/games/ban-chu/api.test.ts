import { describe, expect, it } from "vitest";
import { banChuCompleteSchema, banChuRoundSchema } from "./api";

const word = (i: number) => ({ id: `w${i}`, word: "apple", meaningVi: "quả táo" });
const round = (count: number) => ({ roundId: "3f0c8a0e-7a43-4a52-9a2b-0d1f5f6a7b8c", game: "banchu", words: Array.from({ length: count }, (_, i) => word(i)) });

describe("Bắn chữ API schemas", () => {
  it("accepts a batch of 50 to 80 words only", () => {
    expect([49, 50, 80, 81].map((n) => banChuRoundSchema.safeParse(round(n)).success)).toEqual([false, true, true, false]);
  });
  it("rejects a word longer than 8 letters", () => {
    const bad = round(50);
    bad.words[0] = { ...word(0), word: "vegetables" };
    expect(banChuRoundSchema.safeParse(bad).success).toBe(false);
  });
  it("defaults the time zone to Việt Nam", () => {
    expect(banChuCompleteSchema.parse({ correctWordIds: [], seenWordIds: [] }).tzOffsetMinutes).toBe(420);
  });
});
