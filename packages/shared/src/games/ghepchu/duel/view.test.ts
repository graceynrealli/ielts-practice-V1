import { describe, expect, it } from "vitest";
import { GHEPCHU_DUEL_RULES as RULES } from "./config";
import { answerOf, Story } from "./test-fixtures";
import { viewFor } from "./view";

describe("viewFor while a word is open", () => {
  it("never carries the word, nor what the opponent placed or scored", () => {
    const s = new Story().started();
    s.submit(1, true);
    const view = viewFor(s.room, 0, s.now);
    const text = JSON.stringify(view);
    expect(text).not.toContain(s.puzzle().word);
    expect(text).not.toContain(JSON.stringify(answerOf(s.puzzle())));
    expect(view.match).toMatchObject({ phase: "open", yourResult: null, reveal: null, result: null });
    expect(view.players[1]).toMatchObject({ submitted: true, score: 0 });
    expect(Object.keys(view.match!.puzzle!).sort()).toEqual(["length", "maxHints", "meaningVi", "pos", "slots", "tiles", "topic"]);
  });

  it("shows your own right or wrong and your own hints only", () => {
    const s = new Story().started();
    s.do({ type: "hint", seat: 1, actionId: "h", matchId: "m1", roundIndex: 0, filled: [] });
    s.submit(0, false);
    expect(viewFor(s.room, 0, s.now).match).toMatchObject({ yourResult: { correct: false }, openedHints: [] });
    expect(viewFor(s.room, 1, s.now).match?.openedHints).toHaveLength(1);
  });
});

describe("viewFor after a word closes", () => {
  it("reveals the word and both answers, with scores", () => {
    const s = new Story().started();
    s.submit(0, true, 900);
    s.submit(1, false);
    const view = viewFor(s.room, 1, s.now);
    expect(view.match?.reveal?.word).toBe(s.puzzle().word);
    expect(view.match?.reveal?.answers).toMatchObject([{ seat: 0, correct: true, ms: 900 }, { seat: 1, correct: false, ms: 900 }]);
    expect(view.players.map((p) => p.score)).toEqual([1, 0]);
  });

  it("sums up the played words at the end, also when the opponent has gone", () => {
    const s = new Story().started();
    s.submit(0, true);
    s.submit(1, false);
    s.do({ type: "tick" }, RULES.revealMs);
    s.do({ type: "leave", seat: 1 });
    const view = viewFor(s.room, 0, s.now, { xpAwarded: 1, dailyXpToday: 5, dailyCap: 20 });
    expect(view.match?.result).toMatchObject({ winnerSeat: 0, endReason: "left", xpAwarded: 1, words: [{ correct: [true, false] }] });
    expect(view.players[1]).toMatchObject({ nickname: "Mầm 2222", connected: false });
  });
});
