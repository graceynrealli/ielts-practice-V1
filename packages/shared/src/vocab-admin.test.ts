import { describe, expect, it } from "vitest";
import { ALL_PERMISSIONS, DEFAULT_ROLES } from "./admin";
import { adminVocabQuerySchema } from "./vocab-admin";

describe("vocabulary permissions", () => {
  const byKey = Object.fromEntries(DEFAULT_ROLES.map((r) => [r.key, r.permissions]));

  it("gives a new install's roles the vocabulary work of FEAT-027", () => {
    expect(ALL_PERMISSIONS).toEqual(expect.arrayContaining(["vocab.read", "vocab.edit", "vocab.publish"]));
    expect(byKey["editor"]).toEqual(expect.arrayContaining(["vocab.read", "vocab.edit"]));
    expect(byKey["editor"]).not.toContain("vocab.publish");
    expect(byKey["reviewer"]).toEqual(expect.arrayContaining(["vocab.read", "vocab.publish"]));
    expect(byKey["reviewer"]).not.toContain("vocab.edit");
  });
});

describe("adminVocabQuerySchema", () => {
  it("defaults to the first page of 50", () => {
    expect(adminVocabQuerySchema.parse({})).toEqual({ page: 1, pageSize: 50 });
  });

  it("reads query strings", () => {
    expect(adminVocabQuerySchema.parse({ page: "2", pageSize: "10", unreviewed: "false", level: "A2", topic: "food", status: "draft", q: "  Me " }))
      .toEqual({ page: 2, pageSize: 10, unreviewed: false, level: "A2", topic: "food", status: "draft", q: "Me" });
  });

  it.each([{ page: "0" }, { pageSize: "101" }, { level: "D1" }, { topic: "nope" }, { status: "x" }, { unreviewed: "yes" }, { q: "a".repeat(81) }])("refuses %o", (query) => {
    expect(adminVocabQuerySchema.safeParse(query).success).toBe(false);
  });
});
