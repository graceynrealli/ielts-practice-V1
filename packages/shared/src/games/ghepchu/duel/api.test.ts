import { describe, expect, it } from "vitest";
import { duelCreateRoomSchema, duelJoinSchema, duelReportSchema, duelSubmitSchema, duelViewSchema } from "./api";
import { Story } from "./test-fixtures";
import { viewFor } from "./view";

describe("duel contract", () => {
  it("accepts the three sizes, with or without a topic", () => {
    expect(duelCreateRoomSchema.safeParse({ size: 15, topic: "food" }).success).toBe(true);
    expect(duelCreateRoomSchema.safeParse({ size: 10 }).success).toBe(true);
    expect(duelCreateRoomSchema.safeParse({ size: 12 }).success).toBe(false);
  });

  it("reads a code however it was typed, and refuses look-alike characters", () => {
    expect(duelJoinSchema.parse({ code: " k7m2qx " }).code).toBe("K7M2QX");
    for (const code of ["K7M2Q0", "K7M2QI", "K7M2Q"]) expect(duelJoinSchema.safeParse({ code }).success).toBe(false);
  });

  it("needs a uuid actionId and single letters to submit", () => {
    const base = { actionId: "3f1a9c2e-5b7d-4e21-9a0c-1d2e3f4a5b6c", matchId: "m1", roundIndex: 0, letters: ["a"] };
    expect(duelSubmitSchema.safeParse(base).success).toBe(true);
    expect(duelSubmitSchema.safeParse({ ...base, actionId: "a1" }).success).toBe(false);
    expect(duelSubmitSchema.safeParse({ ...base, letters: ["ab"] }).success).toBe(false);
  });

  it("requires a match to report", () => {
    expect(duelReportSchema.safeParse({ block: true }).success).toBe(false);
  });

  it("describes exactly what the server sends, at every stage", () => {
    const s = new Story();
    const check = () => {
      const view = viewFor(s.room, 0, s.now);
      expect(duelViewSchema.parse(view)).toEqual(view);
    };
    check();
    s.started(1);
    check();
    s.submit(0, true);
    check();
    s.submit(1, false);
    check();
    s.do({ type: "tick" }, 3_000);
    check();
  });

  it("rejects a puzzle that carries its answer", () => {
    const s = new Story().started();
    const view = viewFor(s.room, 0, s.now);
    const leaking = { ...view, match: { ...view.match, puzzle: { ...view.match!.puzzle, word: "lemon" } } };
    expect(duelViewSchema.safeParse(leaking).success).toBe(false);
  });
});
