import type { DuelSession, DuelView } from "@ielts/shared";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Countdown } from "../../duel/countdown";
import { LeaveSheet } from "../../duel/leave-sheet";
import { Lobby } from "../../duel/lobby";
import { ReportSheet } from "../../duel/report-sheet";
import { WaitingRoom } from "../../duel/waiting-room";
import { ghepChuDuelUi } from "./index";
import { MatchScreen } from "./match-screen";

/** What each screen of the duel shows, state by state. Clicking is covered by the session and flow tests. */

type Player = DuelView["players"][number];
type Match = NonNullable<DuelView["match"]>;
type Result = NonNullable<Match["result"]>;

const session = {} as DuelSession;
const nothing = () => undefined;
const inSeconds = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();

const player = (seat: 0 | 1, over: Partial<Player> = {}): Player => ({
  seat, nickname: seat ? "Mầm 2222" : "Mầm 1111", owner: seat === 0, ready: false, connected: true, graceEndsAt: null, score: 0, submitted: false, hintsLeft: 2, ...over,
});
const puzzle = { length: 3, meaningVi: "con mèo", pos: "n", topic: "animals", slots: ["c", null, null], tiles: ["t", "a"], maxHints: 1 };
const match = (over: Partial<Match> = {}): Match => ({
  matchId: "m1", status: "in_progress", roundIndex: 1, total: 10, phase: "open", deadlineAt: inSeconds(20), puzzle, yourResult: null, openedHints: [], reveal: null, result: null, ...over,
});
const view = (over: Partial<DuelView> = {}): DuelView => ({
  game: "ghepchu", version: 1, serverNow: new Date().toISOString(), you: 0, roomId: "r1", code: "K7M2QX", roomStatus: "waiting",
  settings: { topic: null, size: 10 }, players: [player(0), player(1)], match: null, ...over,
});

const reveal = {
  word: "cat",
  answers: [{ seat: 0 as const, letters: ["a", "t"], correct: true, ms: 4200 }, { seat: 1 as const, letters: null, correct: false, ms: null }],
};
const result = (over: Partial<Result> = {}): Result => ({
  winnerSeat: 0, endReason: "finished", words: [{ word: "cat", meaningVi: "con mèo", correct: [true, false] }], xpAwarded: 1, dailyXpToday: 1, dailyCap: 20, ...over,
});

const lobby = (invitedCode = "") => renderToStaticMarkup(createElement(Lobby, { game: "ghepchu", invitedCode, onRoom: nothing }));
const waiting = (state: Partial<DuelView> = {}, online = true) =>
  renderToStaticMarkup(createElement(WaitingRoom, { view: view(state), session, online, onLeave: nothing }));
const matchScreen = (state: Partial<DuelView>, over: Partial<ComponentProps<typeof MatchScreen>> = {}) =>
  renderToStaticMarkup(createElement(MatchScreen, { view: view(state), session, clockOffset: 0, online: true, onLeave: nothing, onAskLeave: nothing, dialog: null, onWaitingRoom: nothing, ...over }));
const finished = (over: Partial<Result> = {}, state: Partial<DuelView> = {}) =>
  matchScreen({ players: [player(0, { score: 1 }), player(1)], match: match({ status: "completed", phase: "reveal", result: result(over) }), ...state });

/** The opening tag and text of the button that says `label`. */
const button = (html: string, label: string): string => new RegExp(`<button[^>]*>(?:(?!</button>).)*${label}(?:(?!</button>).)*</button>`).exec(html)?.[0] ?? "";

describe("lobby", () => {
  it("offers to create a room or join one by code, with the invited code filled in", () => {
    const html = lobby("K7M2QX");
    expect(html).toContain("Tạo phòng");
    expect(html).toContain('value="K7M2QX"');
    for (const size of [10, 15, 20]) expect(button(html, String(size))).not.toBe("");
  });
});

describe("waiting room", () => {
  it("shows the code and waits for a second player", () => {
    const html = waiting({ players: [player(0)] });
    expect(html).toContain("K7M2QX");
    expect(html).toContain("Đang chờ người chơi thứ hai");
    expect(button(html, "Bắt đầu")).toContain("disabled");
  });

  it("lets the owner start only once the guest is ready", () => {
    expect(button(waiting(), "Bắt đầu")).toContain("disabled");
    expect(button(waiting({ players: [player(0), player(1, { ready: true })] }), "Bắt đầu")).not.toContain("disabled");
  });

  it("gives the guest the ready button, and takes it away offline", () => {
    expect(button(waiting({ you: 1 }), "Sẵn sàng")).not.toContain("disabled");
    const offline = waiting({ you: 1 }, false);
    expect(offline).toContain("Đang nối lại");
    expect(button(offline, "Sẵn sàng")).toContain("disabled");
  });
});

describe("countdown", () => {
  const countdown = (online: boolean, seconds: number) =>
    renderToStaticMarkup(createElement(Countdown, { view: view({ match: match({ status: "countdown", puzzle: null, deadlineAt: inSeconds(seconds) }) }), clockOffset: 0, online }));

  it("counts down against the opponent", () => {
    const html = countdown(true, 3);
    expect(html).toContain("Bạn đấu với Mầm 2222");
    expect(html).toContain(">3<");
  });

  it("does not sit on “Đi!” while reconnecting", () => {
    expect(countdown(false, 0)).not.toContain("Đi!");
  });
});

describe("an open word", () => {
  const open = (state: Partial<DuelView> = {}, over: Partial<Match> = {}, online = true) => matchScreen({ match: match(over), ...state }, { online });

  it("shows the meaning, the tiles and never the word", () => {
    const html = open();
    expect(html).toContain("con mèo");
    expect(html).toContain("Từ 2/10");
    expect(html).toContain("Điền đủ ô rồi nộp");
    expect(html).not.toContain("cat");
  });

  it("locks the word once it was submitted and says only whether the player was right", () => {
    const html = open({ players: [player(0, { submitted: true }), player(1)] }, { yourResult: { correct: false, letters: ["t", "a"] } });
    expect(html).toContain("Chưa đúng");
    expect(html).toContain("Chờ bạn kia nộp");
    expect(html).not.toContain("gc-tray");
  });

  it("locks the word when time is up or the connection is gone", () => {
    expect(button(open({}, { deadlineAt: inSeconds(0) }), "Hết giờ")).toContain("disabled");
    const offline = open({}, {}, false);
    expect(offline).toContain("Đồng hồ vẫn chạy");
    expect(button(offline, "Mở 1 chữ")).toContain("disabled");
  });

  it("says when the other one lost the connection, and how long the seat is held", () => {
    const html = open({ players: [player(0), player(1, { connected: false, graceEndsAt: inSeconds(25) })] });
    expect(html).toMatch(/mất kết nối\. Giữ chỗ 2[45] giây/);
  });

  it("opens the answer with what both built", () => {
    const html = open({}, { phase: "reveal", reveal });
    expect(html).toContain("Đáp án");
    expect(html).toContain("cat");
    expect(html).toContain("Không nộp");
  });
});

describe("result", () => {
  it("says who won, the score, the XP and every word", () => {
    const html = finished();
    expect(html).toContain("Bạn thắng!");
    expect(html).toContain("+1 XP");
    expect(html).toContain("con mèo");
    expect(button(html, "Đấu lại")).not.toContain("disabled");
    expect(html).toContain("Báo cáo hoặc chặn");
  });

  it("says when the player lost", () => {
    expect(finished({ winnerSeat: 1, xpAwarded: 0 })).toContain("Bạn thua rồi");
  });

  it("says when the other one asks for a rematch", () => {
    expect(finished()).not.toContain("muốn đấu lại");
    expect(finished({}, { players: [player(0, { score: 1 }), player(1, { nickname: "Mầm 4821", ready: true })] })).toContain("Mầm 4821 muốn đấu lại");
  });

  it("offers the waiting room instead of a rematch once the other one has left", () => {
    const html = finished({ endReason: "left" }, { players: [player(0, { score: 1 }), player(1, { connected: false })] });
    expect(html).toContain("Bạn kia đã rời trận");
    expect(html).toContain("Về phòng chờ, mời bạn khác");
    expect(button(html, "Đấu lại")).toBe("");
  });

  it("shows a cancelled match without a score or XP", () => {
    const html = matchScreen({ match: match({ status: "cancelled", result: result({ winnerSeat: null, endReason: "cancelled", words: [], xpAwarded: 0 }) }) });
    expect(html).toContain("Trận đã huỷ");
    expect(html).toContain("không tính XP");
  });
});

describe("dialogs", () => {
  it("warns before leaving a running match", () => {
    const html = renderToStaticMarkup(createElement(LeaveSheet, { warning: ghepChuDuelUi.leaveWarning, onStay: nothing, onLeave: nothing }));
    expect(html).toContain("bạn thua ngay");
    expect(html).toContain("trận được huỷ");
  });

  it("asks for a reason or a block before a report can be sent", () => {
    const html = renderToStaticMarkup(createElement(ReportSheet, { matchId: "m1", nickname: "Mầm 2222", onSent: nothing, onClose: nothing }));
    expect(html).toContain("Chặn người này");
    expect(button(html, "Gửi")).toContain("disabled");
  });
});
