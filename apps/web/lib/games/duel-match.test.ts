import type { DuelView } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { builtWord, hintButton, hintProblem, opponentGone, resultText, secondsText, waitingView, xpText } from "./duel-match";

type Player = DuelView["players"][number];
type Match = NonNullable<DuelView["match"]>;
type Result = NonNullable<Match["result"]>;

const player = (seat: 0 | 1, extra: Partial<Player> = {}): Player => ({
  seat, nickname: seat === 0 ? "Mầm 1111" : "Mầm 2222", owner: seat === 0, ready: false, connected: true, graceEndsAt: null, score: 0, submitted: false, hintsLeft: 2, ...extra,
});
const result = (extra: Partial<Result> = {}): Result => ({ winnerSeat: 0, endReason: "finished", words: [], xpAwarded: 3, dailyXpToday: 3, dailyCap: 20, ...extra });
const match = (extra: Partial<Match> = {}): Match => ({
  matchId: "m", status: "completed", roundIndex: 9, total: 10, phase: "reveal", deadlineAt: "2026-01-01T00:00:03.000Z", puzzle: null, yourResult: null, openedHints: [], reveal: null, result: result(), ...extra,
});
const view = (scores: [number, number], extra: Partial<Match> = {}, other: Partial<Player> = {}): DuelView => ({
  game: "ghepchu", version: 1, serverNow: "2026-01-01T00:00:00.000Z", you: 0, roomId: "r", code: "K7M2QX", roomStatus: "waiting", settings: { topic: null, size: 10 },
  players: [player(0, { score: scores[0] }), player(1, { score: scores[1], ...other })], match: match(extra),
});
const gone = { connected: false, graceEndsAt: null };

describe("resultText", () => {
  it("says who won", () => {
    expect(resultText(view([3, 2])).title).toBe("Bạn thắng!");
    expect(resultText(view([2, 3], { result: result({ winnerSeat: 1 }) })).title).toBe("Bạn thua rồi");
    expect(resultText(view([2, 2], { result: result({ winnerSeat: null }) })).title).toBe("Hoà nhau!");
  });
  it("explains a win on equal points", () => {
    expect(resultText(view([2, 2])).detail).toContain("nhanh hơn");
    expect(resultText(view([3, 2])).detail).toBe("");
  });
  it("explains a match the other one did not finish", () => {
    expect(resultText(view([1, 0], { result: result({ endReason: "left" }) })).detail).toContain("rời trận");
    expect(resultText(view([1, 0], { result: result({ endReason: "disconnect_timeout" }) })).detail).toContain("mất kết nối");
  });
  it("has no winner when cancelled", () => {
    const text = resultText(view([0, 0], { status: "cancelled", result: result({ winnerSeat: null, endReason: "cancelled" }) }));
    expect(text.title).toBe("Trận đã huỷ");
    expect(text.detail).toContain("Không ai thắng");
  });
});

describe("xpText", () => {
  it("says what was earned", () => {
    expect(xpText(result(), 3, false)).toBe("+3 XP");
    expect(xpText(result({ xpAwarded: 0 }), 0, false)).toBe("+0 XP");
  });
  it("waits for the server to count it", () => {
    expect(xpText(result({ xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 }), 3, false)).toBe("Đang tính XP…");
  });
  it("explains the daily cap", () => {
    expect(xpText(result({ xpAwarded: 1, dailyXpToday: 20 }), 3, false)).toContain("trần");
  });
  it("trusts capReached over the score, since XP is not always 1 for each word", () => {
    expect(xpText(result({ xpAwarded: 1, capReached: false, dailyXpToday: 1 }), 3, false)).toBe("+1 XP");
    expect(xpText(result({ xpAwarded: 1, capReached: false, dailyXpToday: 20 }), 3, false)).toBe("+1 XP");
    expect(xpText(result({ xpAwarded: 9, capReached: true, dailyXpToday: 20 }), 3, false)).toBe("+9 XP. Hôm nay bạn đã đạt trần 20 XP từ game.");
  });
  it("names no number when the cap is 0, sent as 1", () => {
    expect(xpText(result({ xpAwarded: 0, capReached: true, dailyXpToday: 0, dailyCap: 1 }), 3, false)).toBe("+0 XP. Hôm nay bạn đã đạt trần XP từ game.");
  });
  it("gives nothing for a cancelled match", () => {
    expect(xpText(result({ xpAwarded: 0, dailyCap: 0 }), 2, true)).toBe("Trận này không tính XP.");
  });
});

describe("an opponent who is no longer in the room", () => {
  it("is told apart from one who only lost the connection", () => {
    expect(opponentGone(view([0, 0], {}, gone))).toBe(true);
    expect(opponentGone(view([0, 0], {}, { connected: false, graceEndsAt: "2026-01-01T00:00:30.000Z" }))).toBe(false);
    expect(opponentGone(view([0, 0]))).toBe(false);
  });
  it("is not listed in the waiting room the owner goes back to", () => {
    const waiting = waitingView(view([1, 0], {}, gone));
    expect(waiting.match).toBeNull();
    expect(waiting.players.map((p) => p.seat)).toEqual([0]);
    expect(waiting.players[0]?.ready).toBe(false);
  });
});

describe("what is shown of a word", () => {
  it("puts the typed letters into the blanks", () => {
    expect(builtWord([null, "a", null], ["c", "t"])).toEqual(["c", "a", "t"]);
    expect(builtWord([null, "a", null], [])).toEqual(["", "a", ""]);
  });
  it("writes times the Vietnamese way", () => {
    expect(secondsText(4230)).toBe("4,2 giây");
  });
});

describe("hintButton", () => {
  it("counts what is left for the match", () => {
    expect(hintButton({ hintsLeft: 2, opened: 0, maxHints: 2 })).toEqual({ disabled: false, note: "Còn 2 lượt cả trận" });
    expect(hintButton({ hintsLeft: 0, opened: 0, maxHints: 2 })).toEqual({ disabled: true, note: "Hết lượt" });
    expect(hintButton({ hintsLeft: 1, opened: 1, maxHints: 1 })).toEqual({ disabled: true, note: "Phần còn lại tự ghép" });
  });
});

describe("hintProblem", () => {
  const refused = { ok: false, code: "WORD_LIMIT" } as const;
  it("says a hint was used when the server found at most one wrong letter", () => {
    const text = hintProblem(refused, { opened: 0, maxHints: 2 });
    expect(text).toContain("1 chữ sai");
    expect(text).toContain("tính 1 lượt");
    expect(hintProblem(refused, { opened: 1, maxHints: 2 })).toBe(text);
  });
  it("charges nothing when this word already had all its hints", () => {
    expect(hintProblem(refused, { opened: 2, maxHints: 2 })).toContain("không mở thêm được");
  });
  it("says nothing for a hint that went through, and keeps the other refusals", () => {
    expect(hintProblem({ ok: true }, { opened: 0, maxHints: 2 })).toBeNull();
    expect(hintProblem({ ok: false, code: "NO_HINTS" }, { opened: 0, maxHints: 2 })).toContain("hết gợi ý");
  });
});
