import { describe, expect, it } from "vitest";
import { DUEL_RULES } from "./config";
import { nextRoomDeadlineOf, seatOf } from "./engine";
import { gameOf, isRunning } from "./state";
import { TEST_GAME, TestStory, testRules } from "./test-game";
import { baseViewFor } from "./view";

const deadline = (s: TestStory) => nextRoomDeadlineOf(testRules, s.room);

describe("room", () => {
  it("is created for a game that stays with it", () => {
    const s = new TestStory();
    expect(gameOf(s.room)).toBe("memory");
    expect(s.room).toMatchObject({ settings: { topic: null }, status: "waiting", ownerSeat: 0, version: 1 });
  });

  it("is ghepchu when it was stored without a game", () => {
    const stored = { ...new TestStory().room };
    delete stored.game;
    expect(gameOf(stored)).toBe("ghepchu");
  });

  it("seats a second player and refuses a third", () => {
    const s = new TestStory().lobby();
    expect(seatOf(s.room, "ub")).toBe(1);
    expect(s.do({ type: "join", userId: "uc", nickname: "C" })).toEqual({ ok: false, code: "ROOM_FULL" });
  });

  it("frees the seat of a lobby player who stays away, and expires a room that waits too long", () => {
    const s = new TestStory().lobby();
    s.do({ type: "disconnect", seat: 1 });
    s.do({ type: "tick" }, DUEL_RULES.graceMs);
    expect(s.room.players[1]).toBeNull();
    s.do({ type: "tick" }, DUEL_RULES.roomTtlMs);
    expect(s.room.status).toBe("expired");
  });

  it("refuses a game action before there is a match", () => {
    expect(new TestStory().lobby().score(0)).toEqual({ ok: false, code: "WRONG_ROUND" });
  });
});

describe("match", () => {
  it("counts down, then lets the game open and name its own deadline", () => {
    const s = new TestStory().lobby();
    s.do({ type: "start", seat: 0, matchId: "m1", deal: { word: "w" } });
    expect(s.room.match).toMatchObject({ status: "countdown", phaseEndsAt: s.now + DUEL_RULES.countdownMs, opened: false });
    expect(s.room.status).toBe("in_match");
    expect(deadline(s)).toBe(s.now + DUEL_RULES.countdownMs);
    s.do({ type: "tick" }, DUEL_RULES.countdownMs);
    expect(s.room.match).toMatchObject({ status: "in_progress", opened: true });
    expect(deadline(s)).toBe(s.now + TEST_GAME.playMs);
  });

  it("refuses a deal the game cannot play", () => {
    const s = new TestStory().lobby();
    expect(s.do({ type: "start", seat: 0, matchId: "m1", deal: { word: "" } })).toEqual({ ok: false, code: "INVALID" });
    expect(s.room.match).toBeNull();
  });

  it("ends when the game says so and clears ready and rematch", () => {
    const s = new TestStory().started();
    s.score(1);
    s.do({ type: "tick" }, TEST_GAME.playMs);
    expect(s.room.match).toMatchObject({ status: "completed", endReason: "finished", winnerSeat: 1, forfeitedSeat: null, endedAt: s.now });
    expect(s.room.status).toBe("waiting");
    expect(s.room.players.map((p) => p!.ready)).toEqual([false, false]);
  });

  it("ends on the next tick when an action makes the deadline now", () => {
    const s = new TestStory().started();
    for (let i = 0; i < TEST_GAME.goal; i += 1) s.score(0);
    expect(deadline(s)).toBe(s.now);
    s.do({ type: "tick" });
    expect(s.room.match).toMatchObject({ status: "completed", winnerSeat: 0 });
  });

  it("cancels when someone leaves a match with no play in it", () => {
    const s = new TestStory().started();
    s.do({ type: "leave", seat: 1 });
    expect(s.room.match).toMatchObject({ status: "cancelled", endReason: "cancelled", winnerSeat: null });
  });

  it("gives the win to the one who stayed once there was play, telling the game first", () => {
    const s = new TestStory().started();
    s.score(1);
    s.do({ type: "leave", seat: 1 });
    expect(s.room.match).toMatchObject({ status: "completed", endReason: "left", winnerSeat: 0, forfeitedSeat: 1, forfeitSeenBy: 0 });
  });

  it("gives the win after the grace period, and cancels when both are away", () => {
    const s = new TestStory().started();
    s.score(0);
    s.do({ type: "disconnect", seat: 1 });
    s.do({ type: "tick" }, DUEL_RULES.graceMs);
    // Grace periods are settled before the game's own clock.
    expect(s.room.match).toMatchObject({ endReason: "disconnect_timeout", winnerSeat: 0, forfeitedSeat: 1 });
    const both = new TestStory().started();
    both.score(0);
    both.do({ type: "disconnect", seat: 0 });
    both.do({ type: "disconnect", seat: 1 });
    both.do({ type: "tick" }, DUEL_RULES.graceMs);
    expect(both.room.match).toMatchObject({ status: "cancelled", winnerSeat: null });
  });

  it("recovers after a restart, cancelling a match overdue for longer than the grace period", () => {
    const s = new TestStory().started();
    s.score(0);
    s.do({ type: "recover" }, 1_000);
    expect(isRunning(s.room.match)).toBe(true);
    expect(s.room.players.map((p) => p!.connected)).toEqual([false, false]);
    s.do({ type: "recover" }, TEST_GAME.playMs + DUEL_RULES.graceMs);
    expect(s.room.match?.status).toBe("cancelled");
  });

  it("needs both to ask before a rematch", () => {
    const s = new TestStory().started();
    s.do({ type: "tick" }, TEST_GAME.playMs);
    const again = { type: "start", seat: 0, matchId: "m2", deal: { word: "w" } } as const;
    s.do({ type: "rematch", seat: 0 });
    expect(s.do(again)).toEqual({ ok: false, code: "NOT_READY" });
    s.do({ type: "rematch", seat: 1 });
    expect(s.do(again)).toEqual({ ok: true });
  });
});

describe("view", () => {
  it("holds the shared fields, the game's extras and its own view of the match", () => {
    const s = new TestStory().lobby();
    expect(baseViewFor(testRules, s.room, 1, s.now)).toMatchObject({ game: "memory", you: 1, settings: { topic: null }, match: null, players: [{ seat: 0, score: 0, extra: -1 }, { seat: 1 }] });
    s.do({ type: "start", seat: 0, matchId: "m1", deal: { word: "secret" } });
    s.do({ type: "tick" }, 3_000);
    s.score(0);
    s.do({ type: "disconnect", seat: 1 });
    const view = baseViewFor(testRules, s.room, 0, s.now);
    expect(view.players).toMatchObject([{ score: 1, extra: 10, graceEndsAt: null }, { connected: false, graceEndsAt: new Date(s.now + DUEL_RULES.graceMs).toISOString() }]);
    expect(view.match).toEqual({ matchId: "m1", status: "in_progress", seat: 0, xp: null });
    expect(JSON.stringify(view)).not.toContain("secret");
  });
});
