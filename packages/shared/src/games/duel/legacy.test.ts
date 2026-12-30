import { describe, expect, it } from "vitest";
import type { DuelRoom } from "../ghepchu/duel";
import { GHEPCHU_DUEL_RULES, applyDuel, duelViewSchema, viewFor } from "../ghepchu/duel";
import rooms from "./legacy-rooms.fixture.json";
import { applyRoomAction, nextRoomDeadline, roomViewFor } from "./registry";
import { gameOf } from "./state";

/** Rooms captured from the code before the frame: no `game` field (FEAT-029 AC-K3). */
const stored = (name: keyof typeof rooms) => ({ now: rooms[name].now, room: JSON.parse(JSON.stringify(rooms[name].room)) as DuelRoom });
const names = Object.keys(rooms) as (keyof typeof rooms)[];

describe("rooms stored before the frame", () => {
  it.each(names)("reads %s as Ghép chữ, in a view the client accepts", (name) => {
    const { room, now } = stored(name);
    expect(gameOf(room)).toBe("ghepchu");
    const view = roomViewFor(room, 0, now);
    expect(view).toEqual(viewFor(room, 0, now));
    expect(duelViewSchema.parse(view)).toEqual(view);
  });

  it.each(names)("recovers %s after a restart", (name) => {
    const { room, now } = stored(name);
    const step = applyRoomAction(room, { type: "recover" }, now + 1_000);
    expect(step.ack).toEqual({ ok: true });
    expect(step.room.match?.status).toBe(room.match?.status);
    expect(nextRoomDeadline(step.room)).toEqual(expect.any(Number));
  });

  it("plays a stored open word on to the end", () => {
    const { room, now } = stored("open");
    const match = room.match!;
    const letters = [...match.puzzles[0]!.word].filter((_, i) => match.puzzles[0]!.slots[i] === null);
    let current = applyDuel(room, { type: "submit", seat: 1, actionId: "s2", matchId: match.matchId, roundIndex: 0, letters }, now).room;
    expect(current.match?.phase).toBe("reveal");
    for (let i = 0, at = now; i < 10 && current.match?.status !== "completed"; i += 1) {
      at = nextRoomDeadline(current)!;
      current = applyDuel(current, { type: "tick" }, at).room;
      current = applyDuel(current, { type: "connect", seat: 0 }, at).room;
      current = applyDuel(current, { type: "connect", seat: 1 }, at).room;
    }
    expect(current.match).toMatchObject({ status: "completed", endReason: "finished" });
  });

  it("cancels a stored match that was down longer than the grace period", () => {
    const { room, now } = stored("open");
    const step = applyRoomAction(room, { type: "recover" }, now + 30_000 + GHEPCHU_DUEL_RULES.graceMs);
    expect(step.room.match).toMatchObject({ status: "cancelled", winnerSeat: null });
  });
});
