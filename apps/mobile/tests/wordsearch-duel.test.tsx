import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Speech from "expo-speech";
import type { ComponentType } from "react";
import { WORDSEARCH_DUEL_RULES, type WordSearchDuelView } from "@ielts/shared";

import type { DuelMatchProps } from "../components/games/duel/types";
import { boardMetrics } from "../components/games/word-search-board";
import { wordSearchDuelUi } from "../components/games/wordsearch-duel";

jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock("expo-router", () => ({ useRouter: () => ({ back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: () => true }) }));
const mockTopics = jest.fn();
jest.mock("../lib/api", () => ({ API_URL: "http://api.test", api: { getGameTopics: () => mockTopics() } }));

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
const midWords = [word(0, "quả chanh", 5, { firstLetter: "l" }), word(1, "cơm", 4, { firstLetter: "r" })];
const takenLemon = word(0, "quả chanh", 5, { word: "lemon", takenBy: 0, start: [0, 0], end: [0, 4] });
const takenRice = word(1, "cơm", 4, { word: "rice", takenBy: 1, start: [1, 3], end: [1, 0] });
const view = (over: Partial<Match> = {}, players = [player(0), player(1)]): WordSearchDuelView => ({
  game: "wordsearch", version: 1, serverNow: new Date().toISOString(), you: 0, roomId: "r1", code: "K7M2QX", roomStatus: "in_match",
  settings: { topic: null }, players,
  match: { matchId: "m1", status: "in_progress", level: "mid", size: 8, deadlineAt: inSeconds(81), cells, words: midWords, result: null, ...over } as Match,
});

const move = jest.fn();
const onLeave = jest.fn();
const element = (state: WordSearchDuelView, offline = false) => (
  <MatchScreen view={state} session={{ move, rematch: jest.fn() } as never} clockOffset={0} offline={offline} onLeave={onLeave} />
);
const show = async (state = view(), offline = false) => {
  const rendered = await render(element(state, offline));
  return { update: async (next: WordSearchDuelView) => { await rendered.rerender(element(next, offline)); } };
};

const at = (row: number, col: number) => {
  const { padding, cell } = boardMetrics(750, 1334, 8);
  return { nativeEvent: { locationX: padding + (col + 0.5) * cell, locationY: padding + (row + 0.5) * cell } };
};
const touch = async (from: [number, number], to: [number, number]) => {
  const board = screen.getByTestId("word-search-board");
  await fireEvent(board, "responderGrant", at(...from));
  await fireEvent(board, "responderMove", at(...to));
  await fireEvent(board, "responderRelease", at(...to));
  await act(async () => { await Promise.resolve(); });
};

beforeEach(() => {
  move.mockReset().mockResolvedValue({ ok: true });
  onLeave.mockReset();
  jest.mocked(Speech.speak).mockClear();
});

describe("the package", () => {
  it("has no options of its own and creates a room of its game", () => {
    expect(ui.Options).toBeNull();
    expect(ui.createInput("food", null)).toEqual({ game: "wordsearch", topic: "food" });
    expect(ui.createInput(null, null)).toEqual({ game: "wordsearch" });
    expect(ui.settingsSummary(view(), "Đồ ăn")).toContain("120 giây");
  });

  it("offers only topics with enough words", async () => {
    mockTopics.mockResolvedValue([{ key: "food", count: WORDSEARCH_DUEL_RULES.minWords }, { key: "colors", count: WORDSEARCH_DUEL_RULES.minWords - 1 }]);
    await expect(ui.loadTopics()).resolves.toEqual(["food"]);
  });
});

describe("the race", () => {
  it("shows the clock, scores, words left and clues without the words", async () => {
    await show(view({}, [player(0, { score: 1 }), player(1, { score: 2 })]));
    expect(screen.getByLabelText("Còn 81 giây")).toBeTruthy();
    expect(screen.getByLabelText("Tỉ số: bạn 1, Minh 2")).toBeTruthy();
    expect(screen.getByText("Còn 2 từ")).toBeTruthy();
    expect(screen.getByText("l _ _ _ _")).toBeTruthy();
    expect(screen.queryByText(/lemon/)).toBeNull();
    expect(screen.getByLabelText("Nghĩa: quả chanh, 5 chữ cái, chữ đầu l")).toBeTruthy();
  });

  it("waits for the board", async () => {
    await show(view({ cells: [], words: [] }));
    expect(screen.queryByTestId("word-search-board")).toBeNull();
  });

  it("leaves through the frame, which asks first", async () => {
    await show();
    await fireEvent.press(screen.getByLabelText("Thoát trận"));
    expect(onLeave).toHaveBeenCalled();
  });

  it("says that nothing is sent while offline and when the opponent drops", async () => {
    await show(view({}, [player(0), player(1, { connected: false, graceEndsAt: inSeconds(20) })]), true);
    expect(screen.getByText(/không được tính/)).toBeTruthy();
    expect(screen.getByText(/Minh mất mạng/)).toBeTruthy();
  });
});

describe("claiming", () => {
  it("sends a dragged line and two tapped ends", async () => {
    await show();
    await touch([1, 0], [1, 3]);
    await touch([0, 0], [0, 0]);
    await touch([0, 4], [0, 4]);
    expect(move.mock.calls).toEqual([
      ["duel:claim", "1,0-1,3", { start: [1, 0], end: [1, 3] }],
      ["duel:claim", "0,0-0,4", { start: [0, 0], end: [0, 4] }],
    ]);
  });

  it("lets a screen reader pick the two ends", async () => {
    await show();
    for (const [row, col] of [[0, 0], [0, 4]]) {
      const letter = screen.getByLabelText(`Chữ ${cells[row!]![col!]}, hàng ${row! + 1}, cột ${col! + 1}`, { includeHiddenElements: true });
      await fireEvent(letter, "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    }
    expect(move).toHaveBeenCalledWith("duel:claim", "0,0-0,4", { start: [0, 0], end: [0, 4] });
  });

  it("sends nothing once time is up", async () => {
    await show(view({ deadlineAt: inSeconds(-1) }));
    await touch([0, 0], [0, 4]);
    expect(move).not.toHaveBeenCalled();
    expect(screen.getByText(/Hết giờ/)).toBeTruthy();
  });

  it("does not say time is up when the last word was taken early", async () => {
    // The server moves the deadline to now on the last claim, just before it sends the result.
    await show(view({ words: [takenLemon, takenRice], deadlineAt: inSeconds(0) }));
    expect(screen.queryByText(/Hết giờ/)).toBeNull();
  });

  it.each([
    ["NO_WORD", /không phải từ/],
    ["WORD_TAKEN", /có người lấy/],
    ["RATE_LIMITED", /khoanh nhanh quá/],
    ["OFFLINE", /Đoạn khoanh này không được tính/],
    ["TOO_LATE", /Hết giờ rồi, đoạn này không được tính/],
    ["WRONG_ROUND", /khoanh lại/],
  ])("explains %s", async (code, sentence) => {
    move.mockResolvedValue({ ok: false, code });
    await show();
    await touch([0, 0], [0, 4]);
    expect(screen.getByText(sentence)).toBeTruthy();
  });
});

describe("claimed words", () => {
  it("names who took each word and lets both hear it again", async () => {
    await show(view({ words: [takenLemon, takenRice] }));
    expect(screen.getByText("★ lemon · Bạn")).toBeTruthy();
    expect(screen.getByText("● rice · Minh")).toBeTruthy();
    expect(Speech.speak).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText("rice, cơm, Minh đã lấy. Nghe phát âm"));
    expect(Speech.speak).toHaveBeenCalledWith("rice", expect.anything());
  });

  it("speaks a word to whoever takes it, and tells the other", async () => {
    const { update } = await show();
    await update(view({ words: [takenLemon, midWords[1]!] }));
    expect(jest.mocked(Speech.speak).mock.calls.map((call) => call[0])).toEqual(["lemon"]);
    expect(screen.getByText("Bạn lấy được “lemon”")).toBeTruthy();
    await update(view({ words: [takenLemon, takenRice] }));
    expect(Speech.speak).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Minh vừa lấy “rice”")).toBeTruthy();
  });
});

describe("the result", () => {
  const result = (over: object = {}) => ({
    winnerSeat: 1, endReason: "finished", xpAwarded: 1, dailyXpToday: 5, dailyCap: 20,
    words: [
      { word: "lemon", meaningVi: "quả chanh", takenBy: 0, start: [0, 0], end: [0, 4] },
      { word: "rice", meaningVi: "cơm", takenBy: null, start: [1, 3], end: [1, 0] },
    ], ...over,
  });

  it("lists every word with who took it, over a board that takes no touches", async () => {
    await show(view({ status: "completed", words: [takenLemon, midWords[1]!], result: result() as never }, [player(0, { score: 1 }), player(1, { score: 1 })]));
    expect(screen.getByText("Bạn thua rồi")).toBeTruthy();
    expect(screen.getByText("Bằng số từ, Minh đạt trước.")).toBeTruthy();
    expect(screen.getByLabelText("lemon: quả chanh. ★ Bạn")).toBeTruthy();
    expect(screen.getByLabelText("rice: cơm. Chưa ai lấy")).toBeTruthy();
    expect(screen.getByTestId("word-search-board").props.onStartShouldSetResponder).toBeUndefined();
    await fireEvent.press(screen.getByLabelText("Nghe rice"));
    expect(Speech.speak).toHaveBeenCalledWith("rice", expect.anything());
  });

  it("has no board for a match cancelled before it started", async () => {
    await show(view({ status: "cancelled", cells: [], words: [], result: result({ winnerSeat: null, endReason: "cancelled", words: [], xpAwarded: 0 }) as never }));
    expect(screen.getByText("Trận bị hủy")).toBeTruthy();
    expect(screen.queryByTestId("word-search-board")).toBeNull();
  });
});
