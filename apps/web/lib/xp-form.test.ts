import { describe, expect, it } from "vitest";
import { describeXpDetail, hasRowVersionError, isZero, parseXpForm, serverFieldErrors, toFormText, XP_FIELD_ERROR } from "./xp-form";

const ok = { easy: "10", medium: "20", hard: "30" };

describe("parseXpForm", () => {
  it("accepts three integers 0..1000 and carries the row version", () => {
    expect(parseXpForm({ easy: "0", medium: " 20 ", hard: "1000" }, 3)).toEqual({ ok: true, body: { easy: 0, medium: 20, hard: 1000, rowVersion: 3 } });
  });

  it.each([["", "blank"], ["-1", "negative"], ["1.5", "decimal"], ["abc", "text"], ["1001", "too big"], ["1e2", "exponent"], ["١٢", "non-ascii digits"]])(
    "rejects %j (%s) beside its own field only",
    (value) => {
      const result = parseXpForm({ ...ok, medium: value }, 1);
      expect(result).toEqual({ ok: false, errors: { medium: XP_FIELD_ERROR } });
    },
  );

  it("reports every bad field at once", () => {
    const result = parseXpForm({ easy: "", medium: "x", hard: "5" }, 1);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["easy", "medium"]);
  });
});

describe("helpers", () => {
  it("round-trips values to text", () => expect(toFormText({ easy: 1, medium: 2, hard: 3 })).toEqual({ easy: "1", medium: "2", hard: "3" }));
  it("detects zero only for a real zero", () => {
    expect(isZero("0")).toBe(true);
    expect(isZero(" 0 ")).toBe(true);
    expect(isZero("")).toBe(false);
    expect(isZero("10")).toBe(false);
  });
  it("maps API field errors by path", () => {
    expect(serverFieldErrors([{ path: "hard", message: "x" }, { path: "rowVersion", message: "y" }])).toEqual({ hard: XP_FIELD_ERROR });
  });
});

describe("describeXpDetail", () => {
  it("lists only changed levels with old and new value", () => {
    expect(describeXpDetail({ old: { easy: 10, medium: 20, hard: 30 }, new: { easy: 15, medium: 20, hard: 0 } })).toEqual(["Dễ: 10 → 15", "Khó: 30 → 0"]);
  });
  it("returns null for missing or unrelated detail", () => {
    expect(describeXpDetail(null)).toBeNull();
    expect(describeXpDetail({ foo: 1 })).toBeNull();
  });
});

describe("hasRowVersionError", () => {
  it("detects a stale row version among field errors", () => {
    expect(hasRowVersionError([{ path: "easy" }, { path: "rowVersion" }])).toBe(true);
    expect(hasRowVersionError([{ path: "easy" }])).toBe(false);
  });
});
