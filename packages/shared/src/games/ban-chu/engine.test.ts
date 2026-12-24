import { describe, expect, it } from "vitest";
import { createRng } from "../core";
import { banChuInDanger, boardOffset, banChuSummary, createBanChuGame, descend, landShot, pauseGame, quitGame, rowInterval, resumeGame, startShot, swapAmmo, tick, type BanChuState } from "./engine";
import { cellCenter, reachableWords, traceShot } from "./geometry";
import { banChuMessage } from "./text";
import { bubble, manyWords, word } from "./test-fixtures";

const start = (seed = 7) => createBanChuGame(manyWords, createRng(seed));
const reachableIds = (s: BanChuState) => reachableWords(s.board.bubbles, s.board.shift, boardOffset(s)).map((w) => w.id);
/** An angle whose shot lands on the word (right) or anywhere else (wrong). */
const angleFor = (s: BanChuState, right: boolean): number => {
  for (let angle = 12; angle <= 168; angle += 1.5) {
    const { hitId } = traceShot(s.board.bubbles, s.board.shift, angle, boardOffset(s));
    const hit = s.board.bubbles.find((b) => b.id === hitId);
    if (hit && (hit.word?.id === s.ammo.id) === right) return angle;
  }
  throw new Error("no such angle");
};
const play = (s: BanChuState, right: boolean, rng = createRng(11)) => landShot(startShot(s, angleFor(s, right)), rng);

describe("a new ván", () => {
  it("opens with 5 rows and two different reachable words to shoot", () => {
    const s = start();
    expect(Math.max(...s.board.bubbles.map((b) => b.row))).toBe(4);
    expect(reachableIds(s)).toContain(s.ammo.id);
    expect(reachableIds(s)).toContain(s.next?.id);
    expect(s.next?.id).not.toBe(s.ammo.id);
    expect(s.seenWordIds).toEqual([s.ammo.id, s.next?.id]);
  });
  it("is deterministic for a seed", () => {
    expect(start(3)).toEqual(start(3));
  });
  it("disables swapping when only one word can be hit", () => {
    const s = createBanChuGame(manyWords.slice(0, 1), createRng(1));
    expect(s.next).toBeNull();
    expect(swapAmmo(s)).toBe(s);
  });
});

describe("shooting", () => {
  it("keeps one shot in the air and blocks swapping meanwhile", () => {
    const flying = startShot(start(), 90);
    expect(flying.flight).not.toBeNull();
    expect(startShot(flying, 40)).toBe(flying);
    expect(swapAmmo(flying)).toBe(flying);
  });
  it("swaps the two words for free", () => {
    const s = start();
    const swapped = swapAmmo(s);
    expect([swapped.ammo, swapped.next]).toEqual([s.next, s.ammo]);
    expect(swapped.elapsedMs).toBe(s.elapsedMs);
  });
  it("records a hit, loads the next word and never the one just fired", () => {
    const before = start();
    const { state } = play(before, true);
    expect([state.shots, state.hits]).toEqual([1, 1]);
    expect(state.correctWordIds).toEqual([before.ammo.id]);
    expect(state.ammo.id).not.toBe(before.ammo.id);
    expect(reachableIds(state)).toContain(state.ammo.id);
    expect(state.flight).toBeNull();
  });
  it("records the missed word for review and does not change the input", () => {
    const before = start();
    const copy = structuredClone(before);
    const { state } = play(before, false);
    expect(state.missed.map((w) => w.id)).toEqual([before.ammo.id]);
    expect(state.hits).toBe(0);
    expect(before).toEqual(copy);
  });
});

describe("clock", () => {
  it("has no time limit", () => {
    const later = tick(start(), 3_600_000);
    expect([later.phase, later.elapsedMs]).toEqual(["playing", 3_600_000]);
  });
  it("can be ended by the player, keeping what was earned and dropping a shot in the air", () => {
    const over = quitGame(pauseGame(startShot(start(), 90)));
    expect([over.phase, over.flight, over.lives]).toEqual(["over", null, 3]);
    expect(landShot(over, createRng(1)).state).toBe(over);
    expect(quitGame(over)).toBe(over);
  });
  it("stands still while paused", () => {
    const paused = pauseGame(startShot(start(), 90));
    expect(tick(paused, 5_000)).toBe(paused);
    expect(landShot(paused, createRng(1)).state).toBe(paused);
    expect(resumeGame(paused).phase).toBe("playing");
  });
});

describe("summary and texts", () => {
  it("shows at most the 6 latest missed words, without repeats", () => {
    const missed = ["a", "b", "c", "d", "e", "f", "g"].map(word);
    expect(banChuSummary({ ...start(), missed }).missed.map((w) => w.id)).toEqual(["b", "c", "d", "e", "f", "g"]);
  });
  it("keeps the answer after a miss, even when a heart goes with it", () => {
    const message = banChuMessage([{ type: "miss", word: word("cat"), answerBubbleId: 1 }, { type: "deadline" }]);
    expect(message).toBe("nghĩa cat là cat");
  });
  it("describes a hit with its bonuses", () => {
    const fallen = [bubble(1, 0, 0, 0)].map((b) => ({ ...b, center: { x: 0, y: 0 } }));
    const message = banChuMessage([{ type: "hit", word: word("cat") }, { type: "popped", bubbles: fallen }, { type: "bombReady" }]);
    expect(message).toBe("cat = nghĩa cat  ·  Có bóng nổ!");
  });
});

describe("whole ván runs with random angles", () => {
  it.each([50, 80])("never breaks the board rules with a batch of %i words", (size) => {
    const words = manyWords.slice(0, size);
    const reached: number[] = [];
    const blocked: number[] = [];
    for (let seed = 1; seed <= 20; seed += 1) {
      const rng = createRng(seed);
      let s = createBanChuGame(words, rng);
      for (let shot = 0; shot < 60 && s.phase === "playing"; shot += 1) {
        // Every other shot aims at the answer so hits, drops and bombs happen too.
        const aimed = shot % 2 === 0 && reachableIds(s).includes(s.ammo.id);
        const angle = aimed ? angleFor(s, true) : 12 + rng() * 156;
        if (shot % 2 === 0) (aimed ? reached : blocked).push(shot);
        s = landShot(startShot(s, angle), rng).state;
        const names = s.board.bubbles.flatMap((b) => (b.word ? [b.word.word] : []));
        const cells = s.board.bubbles.map((b) => `${b.row}:${b.col}`);
        expect(new Set(names).size).toBe(names.length);
        expect(new Set(cells).size).toBe(cells.length);
        expect(Math.max(...s.board.bubbles.map((b) => b.row))).toBeLessThan(9);
        expect(reachableIds(s)).toContain(s.ammo.id);
        if (s.next) expect(reachableIds(s)).toContain(s.next.id);
        s = tick(s, 1_000);
      }
    }
    expect(blocked.length).toBeLessThan(reached.length / 20);
  });
});

describe("the ceiling coming down on its own", () => {
  const due = (s = start()) => tick(s, 9_000);
  const rowsOf = (s: BanChuState) => Math.max(...s.board.bubbles.map((b) => b.row)) + 1;

  it("counts down to the next row with the clock", () => {
    expect([start().nextRowMs, tick(start(), 4_000).nextRowMs]).toEqual([9_000, 5_000]);
    expect(descend(start(), createRng(1)).events).toEqual([]);
  });
  it("adds one row when due and keeps the words already loaded", () => {
    const before = due();
    const { state, events } = descend(before, createRng(1));
    expect(rowsOf(state)).toBe(rowsOf(before) + 1);
    expect(state.nextRowMs).toBe(9_000);
    expect(events.map((e) => e.type)).toEqual(["rowPushed"]);
    expect([state.ammo, state.next]).toEqual([before.ammo, before.next]);
  });
  it("waits for the shot in the air to land", () => {
    const flying = startShot(due(), 90);
    expect(descend(flying, createRng(1)).state).toBe(flying);
  });
  it("loses after the board reaches the line 3 times", () => {
    let s = start();
    const rng = createRng(2);
    const lives: number[] = [];
    for (let i = 0; i < 20 && s.phase === "playing"; i += 1) {
      s = descend({ ...s, nextRowMs: 0 }, rng).state;
      if (lives.at(-1) !== s.lives) lives.push(s.lives);
    }
    expect(lives).toEqual([3, 2, 1, 0]);
    expect([s.phase, s.flight]).toEqual(["over", null]);
  });
  it("warns when the next row will cost a heart", () => {
    let s = start();
    const rng = createRng(2);
    const seen: [number, boolean][] = [];
    for (let i = 0; i < 5; i += 1) {
      seen.push([rowsOf(s), banChuInDanger(s)]);
      s = descend({ ...s, nextRowMs: 0 }, rng).state;
    }
    expect(seen).toEqual([[5, false], [6, false], [7, false], [8, false], [9, true]]);
    expect(banChuInDanger({ ...s, phase: "over" })).toBe(false);
  });
  it("speeds up by a second every minute, down to 5 seconds a row", () => {
    expect([0, 59_999, 60_000, 180_000, 240_000, 600_000].map(rowInterval)).toEqual([9_000, 9_000, 8_000, 6_000, 5_000, 5_000]);
  });
  it("gives the next row the pace of the moment it is dealt, without a jump", () => {
    const late = { ...start(), elapsedMs: 120_000, nextRowMs: 0 };
    const { state } = descend(late, createRng(1));
    expect([state.rowEveryMs, state.nextRowMs, boardOffset(state)]).toEqual([7_000, 7_000, -56]);
    expect(boardOffset(tick(state, 3_500))).toBe(-28);
  });
});

describe("creeping down", () => {
  const lowest = (s: BanChuState) => {
    const bottom = s.board.bubbles.reduce((a, b) => (b.row > a.row ? b : a));
    return { id: bottom.id, y: cellCenter(bottom, s.board.shift).y + boardOffset(s) };
  };

  it("starts one row up and slides down steadily until the next row is due", () => {
    expect([boardOffset(start()), boardOffset(tick(start(), 4_500)), boardOffset(tick(start(), 9_500))]).toEqual([-56, -28, 0]);
  });
  it("does not jump when the next row is dealt", () => {
    const due = tick(start(), 9_000);
    const before = lowest(due);
    const after = descend(due, createRng(1)).state;
    const same = after.board.bubbles.find((b) => b.id === before.id)!;
    expect(cellCenter(same, after.board.shift).y + boardOffset(after)).toBeCloseTo(before.y);
  });
  it("aims at where the bubbles are now", () => {
    const s = start();
    const still = traceShot(s.board.bubbles, s.board.shift, 90);
    const moved = traceShot(s.board.bubbles, s.board.shift, 90, -20);
    expect(moved.end.y).toBeCloseTo(still.end.y - 20, 0);
    expect(startShot(s, 90).flight?.offsetY).toBe(-56);
  });
  it("sticks a missed shot next to what it touched, however far the board has crept", () => {
    const s = tick(start(), 4_500);
    const { state, events } = play(s, false);
    expect(events.map((e) => e.type)).toContain("miss");
    const rock = state.board.bubbles.find((b) => !b.word)!;
    const end = startShot(s, angleFor(s, false)).flight!.end;
    expect(Math.abs(cellCenter(rock, state.board.shift).y + boardOffset(s) - end.y)).toBeLessThan(70);
  });
});
