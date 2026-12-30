// @vitest-environment jsdom
import { WORDSEARCH_DUEL_RULES, type WordSearchDuelView } from "@ielts/shared";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement, type ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { speak } from "../../../lib/speak";
import type { DuelMatchProps } from "../duel/types";
import { wordSearchDuelUi } from "./index";

vi.mock("../../../lib/sound", () => ({ playSound: vi.fn(), preloadSounds: vi.fn() }));
vi.mock("../../../lib/speak", () => ({ speak: vi.fn() }));
const getTopics = vi.fn();
vi.mock("../../../lib/games/client", async (original) => ({ ...(await original<object>()), getTopics: () => getTopics() }));

type Match = NonNullable<WordSearchDuelView["match"]>;
type Player = WordSearchDuelView["players"][number];
const ui = wordSearchDuelUi!;
const MatchScreen = ui.Match as unknown as ComponentType<DuelMatchProps<WordSearchDuelView>>;

const inSeconds = (s: number) => new Date(Date.now() + s * 1000).toISOString();
const player = (seat: 0 | 1, over: Partial<Player> = {}): Player => ({
  seat, nickname: seat ? "Minh" : "Lan", owner: seat === 0, ready: false, connected: true, graceEndsAt: null, score: 0, ...over,
});
/** Row 0 spells "lemon"; row 1 spells "rice" backwards. */
const cells = ["lemonqat", "ecirqqqq", ...Array<string>(6).fill("qqqqqqqq")].map((row) => [...row]);
const word = (index: number, meaningVi: string, length: number, over: object = {}) => ({ index, meaningVi, length, takenBy: null, ...over });
const midWords = [word(0, "quả chanh", 5, { firstLetter: "l" }), word(1, "cơm", 4, { firstLetter: "r" }), word(2, "bánh mì", 5, { firstLetter: "b" })];
const takenLemon = word(0, "quả chanh", 5, { word: "lemon", takenBy: 0, start: [0, 0], end: [0, 4] });
const takenRice = word(1, "cơm", 4, { word: "rice", takenBy: 1, start: [1, 3], end: [1, 0] });
const match = (over: Partial<Match> = {}): Match => ({
  matchId: "m1", status: "in_progress", level: "mid", size: 8, deadlineAt: inSeconds(81), cells, words: midWords, result: null, ...over,
} as Match);
const view = (over: Partial<Match> = {}, players = [player(0), player(1)]): WordSearchDuelView => ({
  game: "wordsearch", version: 1, serverNow: new Date().toISOString(), you: 0, roomId: "r1", code: "K7M2QX", roomStatus: "in_match",
  settings: { topic: null }, players, match: match(over),
});

const move = vi.fn(async () => ({ ok: true }) as unknown);
const onAskLeave = vi.fn();
const props = (state: WordSearchDuelView, over: object = {}): DuelMatchProps<WordSearchDuelView> => ({
  view: state, session: { move, rematch: vi.fn() } as never, clockOffset: 0, online: true,
  onLeave: vi.fn(), onAskLeave, dialog: null, onWaitingRoom: vi.fn(), ...over,
});
const show = (state = view(), over: object = {}) => {
  const rendered = render(createElement(MatchScreen, props(state, over)));
  return { ...rendered, update: (next: WordSearchDuelView) => rendered.rerender(createElement(MatchScreen, props(next, over))) };
};
const cell = (r: number, c: number) => document.querySelector<HTMLButtonElement>(`[data-cell="${r},${c}"]`)!;
const flush = () => act(async () => { for (let i = 0; i < 5; i += 1) await Promise.resolve(); });
/** Keyboard and screen readers: a click with no pointer count. */
const pick = async (from: [number, number], to: [number, number]) => {
  fireEvent.click(cell(...from));
  fireEvent.click(cell(...to));
  await flush();
};
const text = () => document.body.textContent ?? "";

class FakePointerEvent extends MouseEvent {
  pointerId = 1;
}

beforeEach(() => {
  move.mockReset().mockResolvedValue({ ok: true });
  onAskLeave.mockReset();
  vi.mocked(speak).mockReset();
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal("PointerEvent", FakePointerEvent);
  HTMLElement.prototype.setPointerCapture = () => {};
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the package", () => {
  it("has no options of its own and creates a room of its game", () => {
    expect(ui.Options).toBeNull();
    expect(ui.createInput("food", null)).toEqual({ game: "wordsearch", topic: "food" });
    expect(ui.createInput(null, null)).toEqual({ game: "wordsearch" });
  });

  it("offers only topics with enough words", async () => {
    getTopics.mockResolvedValue([{ key: "food", count: WORDSEARCH_DUEL_RULES.minWords }, { key: "colors", count: WORDSEARCH_DUEL_RULES.minWords - 1 }]);
    await expect(ui.loadTopics()).resolves.toEqual(["food"]);
  });

  it("sums up the room", () => {
    expect(ui.settingsSummary(view(), "Đồ ăn")).toContain("Đồ ăn");
    expect(ui.settingsSummary(view(), "Đồ ăn")).toContain("120 giây");
  });
});

describe("the race", () => {
  it("shows the clock, both scores, how many words are left and the mid clues", () => {
    show(view({ words: midWords }, [player(0, { score: 1 }), player(1, { score: 2 })]));
    expect(screen.getByRole("timer").textContent).toContain("81");
    expect(screen.getByLabelText("Tỉ số: Bạn 1, Minh 2")).toBeTruthy();
    expect(text()).toContain("Còn 3 từ");
    expect(text()).toContain("l _ _ _ _");
    // The board itself spells the words; the clue list must not.
    expect(document.querySelector(".ws-clues")!.textContent).not.toContain("lemon");
    expect(screen.getByLabelText("Nghĩa: quả chanh, 5 chữ cái, chữ đầu l")).toBeTruthy();
    expect(screen.getAllByRole("gridcell")).toHaveLength(64);
  });

  it("shows the English word on the easy level", () => {
    show(view({ level: "easy", words: [word(0, "quả chanh", 5, { word: "lemon" })] }));
    expect(screen.getByLabelText("Nghĩa: quả chanh, 5 chữ cái, từ lemon").textContent).toContain("lemon");
  });

  it("waits for the board", () => {
    show(view({ cells: [], words: [] }));
    expect(text()).toContain("Đang mở bảng");
  });

  it("warns in the last ten seconds", () => {
    const { update } = show();
    expect(screen.getByRole("timer").getAttribute("data-hurry")).toBe("false");
    update(view({ deadlineAt: inSeconds(9) }));
    expect(screen.getByRole("timer").getAttribute("data-hurry")).toBe("true");
  });

  it("asks the frame before leaving and keeps its dialog inside the screen", () => {
    const { container } = show(view(), { dialog: createElement("p", null, "hỏi rời trận") });
    fireEvent.click(screen.getByRole("button", { name: "Rời trận" }));
    expect(onAskLeave).toHaveBeenCalled();
    expect(container.firstElementChild?.textContent).toContain("hỏi rời trận");
  });

  it("says that nothing is sent while offline, and when the opponent drops", () => {
    show(view({}, [player(0), player(1, { connected: false, graceEndsAt: inSeconds(20) })]), { online: false });
    expect(text()).toContain("không được tính");
    expect(text()).toContain("Bạn kia mất kết nối");
  });
});

describe("claiming", () => {
  it("sends the two ends picked with the keyboard or a screen reader", async () => {
    show();
    await pick([0, 0], [0, 4]);
    expect(move).toHaveBeenCalledWith("duel:claim", "0,0-0,4", { start: [0, 0], end: [0, 4] });
  });

  it("sends a dragged line, and two tapped ends", async () => {
    show();
    const field = document.querySelector<HTMLElement>(".ws-field")!;
    field.getBoundingClientRect = () => ({ left: 0, top: 0, width: 320, height: 320 }) as DOMRect;
    const board = document.querySelector<HTMLElement>(".ws-board")!;
    const at = (r: number, c: number) => ({ clientX: c * 40 + 20, clientY: r * 40 + 20, button: 0 });
    fireEvent.pointerDown(board, at(1, 0));
    fireEvent.pointerMove(board, at(1, 3));
    fireEvent.pointerUp(board, at(1, 3));
    fireEvent.pointerDown(board, at(0, 0));
    fireEvent.pointerUp(board, at(0, 0));
    fireEvent.pointerDown(board, at(0, 4));
    fireEvent.pointerUp(board, at(0, 4));
    await flush();
    expect(move.mock.calls.map((call) => (call as unknown[])[1])).toEqual(["1,0-1,3", "0,0-0,4"]);
  });

  it("does not send a single letter", async () => {
    show();
    await pick([0, 0], [0, 0]);
    expect(move).not.toHaveBeenCalled();
  });

  it("stops taking lines once time is up", async () => {
    show(view({ deadlineAt: inSeconds(-1) }));
    await pick([0, 0], [0, 4]);
    expect(move).not.toHaveBeenCalled();
    expect(text()).toContain("Hết giờ");
  });

  it("does not say time is up when the last word was taken early", () => {
    // The server moves the deadline to now on the last claim, just before it sends the result.
    show(view({ words: [takenLemon, takenRice], deadlineAt: inSeconds(0) }));
    expect(text()).not.toContain("Hết giờ");
  });

  it.each([
    ["NO_WORD", "không phải từ"],
    ["WORD_TAKEN", "có người lấy"],
    ["RATE_LIMITED", "khoanh nhanh quá"],
    ["OFFLINE", "không được tính"],
    ["TOO_LATE", "Hết giờ rồi, đoạn này không được tính"],
    ["WRONG_ROUND", "khoanh lại"],
  ])("explains %s", async (code, sentence) => {
    move.mockResolvedValue({ ok: false, code });
    show();
    await pick([0, 0], [0, 4]);
    expect(screen.getByRole("alert").textContent).toContain(sentence);
  });
});

describe("claimed words", () => {
  it("names who took each word and lets both hear it again", () => {
    show(view({ words: [takenLemon, takenRice, midWords[2]!] }));
    const mine = screen.getByRole("button", { name: "lemon, quả chanh, Bạn đã lấy. Nghe phát âm" });
    const theirs = screen.getByRole("button", { name: "rice, cơm, Minh đã lấy. Nghe phát âm" });
    expect(mine.textContent).toContain("★ lemon · Bạn");
    expect(theirs.textContent).toContain("● rice · Minh");
    expect(speak).not.toHaveBeenCalled();
    fireEvent.click(theirs);
    expect(speak).toHaveBeenCalledWith("rice", true);
  });

  it("speaks a word to whoever takes it, and tells the other", () => {
    const { update } = show();
    update(view({ words: [takenLemon, midWords[1]!, midWords[2]!] }));
    expect(vi.mocked(speak).mock.calls).toEqual([["lemon"]]);
    expect(text()).toContain("Bạn lấy được “lemon”");
    update(view({ words: [takenLemon, takenRice, midWords[2]!] }));
    expect(speak).toHaveBeenCalledOnce();
    expect(text()).toContain("Minh vừa lấy “rice”");
  });
});

describe("the result", () => {
  const finished = (over: object = {}) => ({
    winnerSeat: 1, endReason: "finished", xpAwarded: 1, dailyXpToday: 5, dailyCap: 20,
    words: [
      { word: "lemon", meaningVi: "quả chanh", takenBy: 0, start: [0, 0], end: [0, 4] },
      { word: "rice", meaningVi: "cơm", takenBy: 1, start: [1, 3], end: [1, 0] },
      { word: "bread", meaningVi: "bánh mì", takenBy: null, start: [2, 0], end: [6, 4] },
    ], ...over,
  });

  it("lists every word with who took it, and shows where the others were", () => {
    show(view({ status: "completed", words: [takenLemon, takenRice, midWords[2]!], result: finished() as never }, [player(0, { score: 1 }), player(1, { score: 1 })]));
    expect(screen.getByRole("heading", { name: "Bạn thua rồi" })).toBeTruthy();
    expect(text()).toContain("đạt trước");
    const rows = [...document.querySelectorAll(".wsd-words li")].map((li) => li.textContent);
    expect(rows).toEqual([expect.stringContaining("★ Bạn"), expect.stringContaining("● Minh"), expect.stringContaining("Chưa ai lấy")]);
    expect(screen.getByRole("img", { name: "Vị trí các từ trên bảng" }).querySelectorAll("line")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Nghe bread" }));
    expect(speak).toHaveBeenCalledWith("bread", true);
  });

  it("has no board for a match cancelled before it started", () => {
    show(view({ status: "cancelled", cells: [], words: [], result: finished({ winnerSeat: null, endReason: "cancelled", words: [], xpAwarded: 0 }) as never }));
    expect(screen.getByRole("heading", { name: "Trận đã huỷ" })).toBeTruthy();
    expect(screen.queryByRole("img", { name: "Vị trí các từ trên bảng" })).toBeNull();
  });
});
