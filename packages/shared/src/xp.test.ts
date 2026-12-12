import { describe, expect, it } from "vitest";
import {
  DEFAULT_XP_CONFIG,
  awardGuestLevel,
  guestTotalXp,
  guestXpByDifficulty,
  maxXp,
  xpConfigUpdateSchema,
  xpFor,
  xpValuesSchema,
  type GuestLevel,
} from "./xp";
import { ALL_PERMISSIONS, DEFAULT_ROLES, permissionSchema } from "./admin";

describe("xpValuesSchema (AC35)", () => {
  const ok = { easy: 10, medium: 20, hard: 30 };
  it("accepts integers 0..1000", () => {
    expect(xpValuesSchema.safeParse(ok).success).toBe(true);
    expect(xpValuesSchema.safeParse({ easy: 0, medium: 0, hard: 1000 }).success).toBe(true);
  });
  it.each([
    ["negative", { ...ok, easy: -1 }],
    ["decimal", { ...ok, medium: 2.5 }],
    ["too large", { ...ok, hard: 1001 }],
    ["text", { ...ok, easy: "10" }],
    ["empty string", { ...ok, easy: "" }],
    ["null", { ...ok, easy: null }],
    ["NaN", { ...ok, easy: Number.NaN }],
    ["missing level", { easy: 1, medium: 2 }],
  ])("rejects %s", (_name, input) => {
    expect(xpValuesSchema.safeParse(input).success).toBe(false);
  });
  it("reports the error on the offending field with the Vietnamese message", () => {
    const r = xpValuesSchema.safeParse({ ...ok, medium: -5 });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0]?.path).toEqual(["medium"]);
      expect(r.error.issues[0]?.message).toBe("Nhập số nguyên từ 0 đến 1000");
    }
  });
});

describe("xpConfigUpdateSchema", () => {
  it("requires rowVersion as a non-negative integer", () => {
    expect(xpConfigUpdateSchema.safeParse({ easy: 1, medium: 2, hard: 3, rowVersion: 0 }).success).toBe(true);
    expect(xpConfigUpdateSchema.safeParse({ easy: 1, medium: 2, hard: 3 }).success).toBe(false);
    expect(xpConfigUpdateSchema.safeParse({ easy: 1, medium: 2, hard: 3, rowVersion: -1 }).success).toBe(false);
    expect(xpConfigUpdateSchema.safeParse({ easy: 1, medium: 2, hard: 3, rowVersion: 1.5 }).success).toBe(false);
  });
});

describe("defaults and helpers", () => {
  it("DEFAULT_XP_CONFIG is 10/20/30 (D7) and valid", () => {
    expect(DEFAULT_XP_CONFIG).toEqual({ easy: 10, medium: 20, hard: 30 });
    expect(xpValuesSchema.safeParse(DEFAULT_XP_CONFIG).success).toBe(true);
  });
  it("xpFor picks the level value; maxXp sums the three (times lessons)", () => {
    expect(xpFor(DEFAULT_XP_CONFIG, "medium")).toBe(20);
    expect(maxXp(DEFAULT_XP_CONFIG)).toBe(60);
    expect(maxXp(DEFAULT_XP_CONFIG, 14)).toBe(840);
    expect(maxXp({ easy: 0, medium: 0, hard: 0 })).toBe(0);
  });
});

describe("awardGuestLevel (AC45)", () => {
  const cfg = DEFAULT_XP_CONFIG;
  const pass = { score: 100, passed: true };

  it("gives XP once at the first full pass and records the pair", () => {
    const a = awardGuestLevel([], "l1", "medium", pass, cfg);
    expect(a).toMatchObject({ xpAwarded: 20, firstPass: true });
    expect(a.levels).toEqual([{ lessonId: "l1", difficulty: "medium", status: "passed", bestScore: 100, xpAwarded: 20 }]);
  });

  it("gives nothing for a later pass of the same pair (retry of the whole level)", () => {
    const first = awardGuestLevel([], "l1", "medium", pass, cfg);
    const again = awardGuestLevel(first.levels, "l1", "medium", pass, cfg);
    expect(again).toMatchObject({ xpAwarded: 0, firstPass: false });
    expect(guestTotalXp(again.levels)).toBe(20);
    expect(again.levels).toHaveLength(1);
  });

  it("a failed attempt records attempted and a later pass still gets XP", () => {
    const failed = awardGuestLevel([], "l1", "easy", { score: 60, passed: false }, cfg);
    expect(failed).toMatchObject({ xpAwarded: 0, firstPass: false });
    expect(failed.levels[0]).toMatchObject({ status: "attempted", bestScore: 60, xpAwarded: 0 });
    const passed = awardGuestLevel(failed.levels, "l1", "easy", pass, cfg);
    expect(passed).toMatchObject({ xpAwarded: 10, firstPass: true });
    expect(passed.levels[0]).toMatchObject({ status: "passed", bestScore: 100 });
  });

  it("never lowers status or best score", () => {
    const first = awardGuestLevel([], "l1", "hard", pass, cfg);
    const worse = awardGuestLevel(first.levels, "l1", "hard", { score: 40, passed: false }, cfg);
    expect(worse.levels[0]).toMatchObject({ status: "passed", bestScore: 100, xpAwarded: 30 });
  });

  it("retry mode never changes anything or gives XP", () => {
    const none = awardGuestLevel([], "l1", "easy", { ...pass, mode: "retry" }, cfg);
    expect(none).toEqual({ levels: [], xpAwarded: 0, firstPass: false });
    const failed = awardGuestLevel([], "l1", "easy", { score: 50, passed: false }, cfg).levels;
    const retry = awardGuestLevel(failed, "l1", "easy", { ...pass, mode: "retry" }, cfg);
    expect(retry.levels).toEqual(failed);
    expect(retry.xpAwarded).toBe(0);
  });

  it("XP 0 still counts as passed: raising the value later does not pay out", () => {
    const zero = { easy: 0, medium: 0, hard: 0 };
    const first = awardGuestLevel([], "l1", "easy", pass, zero);
    expect(first).toMatchObject({ xpAwarded: 0, firstPass: true });
    expect(first.levels[0]).toMatchObject({ status: "passed", xpAwarded: 0 });
    const later = awardGuestLevel(first.levels, "l1", "easy", pass, DEFAULT_XP_CONFIG);
    expect(later).toMatchObject({ xpAwarded: 0, firstPass: false });
  });

  it("a level only passes by an explicit passed flag (open-only level has score 0 but passes)", () => {
    const a = awardGuestLevel([], "l1", "easy", { score: 0, passed: true }, cfg);
    expect(a).toMatchObject({ xpAwarded: 10, firstPass: true });
  });

  it("uses the config given at the time and keeps other pairs separate; does not mutate input", () => {
    const start: GuestLevel[] = [{ lessonId: "l1", difficulty: "easy", status: "passed", bestScore: 100, xpAwarded: 10 }];
    const snapshot = JSON.parse(JSON.stringify(start)) as unknown;
    const a = awardGuestLevel(start, "l1", "hard", pass, { easy: 1, medium: 2, hard: 99 });
    expect(a.xpAwarded).toBe(99);
    expect(start).toEqual(snapshot);
    const b = awardGuestLevel(a.levels, "l2", "easy", pass, cfg);
    expect(guestTotalXp(b.levels)).toBe(10 + 99 + 10);
    expect(guestXpByDifficulty(b.levels)).toEqual({ easy: 20, medium: 0, hard: 99 });
  });
});

describe("xp.manage permission (AC34)", () => {
  it("exists, and only the admin role has it by default", () => {
    expect(permissionSchema.safeParse("xp.manage").success).toBe(true);
    expect(ALL_PERMISSIONS).toContain("xp.manage");
    const byKey = Object.fromEntries(DEFAULT_ROLES.map((r) => [r.key, r.permissions]));
    expect(byKey["admin"]).toContain("xp.manage");
    expect(byKey["editor"]).not.toContain("xp.manage");
    expect(byKey["reviewer"]).not.toContain("xp.manage");
  });
});
