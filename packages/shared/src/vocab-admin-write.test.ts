import { describe, expect, it } from "vitest";
import { vocabBulkSchema, vocabEditSchema, vocabNewWordSchema, vocabRowVersionSchema } from "./vocab-admin";

const fields = { pos: "n", meaningVi: " mẹ ", level: "A1", topic: "family", exampleEn: "My mother is kind." };
const paths = (result: { success: boolean; error?: { issues: { path: (string | number)[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path.join(".")).sort() ?? [];

describe("admin vocabulary write schemas", () => {
  it("accepts a new word and trims the text", () => {
    expect(vocabNewWordSchema.parse({ ...fields, word: "mother" })).toEqual({ ...fields, meaningVi: "mẹ", word: "mother" });
  });

  it("names each bad field", () => {
    const bad = { word: "Ab", pos: "x", meaningVi: "  ", level: "D1", topic: "nope", exampleEn: "a" };
    expect(paths(vocabNewWordSchema.safeParse(bad))).toEqual(["exampleEn", "level", "meaningVi", "pos", "topic", "word"]);
  });

  it("explains every bad or missing text in Vietnamese, and refuses a NUL byte", () => {
    const messages = (input: object) => vocabNewWordSchema.safeParse(input).error?.issues.map((issue) => issue.message) ?? [];
    const good = { ...fields, word: "mother" };
    expect(messages({ ...good, word: "Ab" })).toEqual(["Từ gồm 3-12 chữ thường a-z, không dấu."]);
    expect(messages({ pos: "n", level: "A1", topic: "family" })).toEqual(["Nhập nghĩa của từ.", "Nhập câu ví dụ.", "Từ gồm 3-12 chữ thường a-z, không dấu."]);
    expect(paths(vocabNewWordSchema.safeParse({ ...good, meaningVi: "a\u0000", exampleEn: "ex\u0000" }))).toEqual(["exampleEn", "meaningVi"]);
  });

  it("refuses word on an edit and unknown fields", () => {
    expect(vocabEditSchema.safeParse({ ...fields, rowVersion: 1 }).success).toBe(true);
    expect(vocabEditSchema.safeParse({ ...fields, rowVersion: 1, word: "mother" }).success).toBe(false);
    expect(vocabNewWordSchema.safeParse({ ...fields, word: "mother", status: "published" }).success).toBe(false);
    expect(vocabRowVersionSchema.safeParse({ rowVersion: 0 }).success).toBe(false);
  });

  it("limits a bulk request to 1..100 words", () => {
    const item = { id: "3f2b1c4e-1111-4222-8333-944455556666", rowVersion: 1 };
    expect(vocabBulkSchema.safeParse({ action: "review", items: [item] }).success).toBe(true);
    expect(vocabBulkSchema.safeParse({ action: "review", items: [] }).success).toBe(false);
    expect(vocabBulkSchema.safeParse({ action: "review", items: Array(101).fill(item) }).success).toBe(false);
    expect(vocabBulkSchema.safeParse({ action: "delete", items: [item] }).success).toBe(false);
  });
});
