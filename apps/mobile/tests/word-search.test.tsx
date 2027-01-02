import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Speech from "expo-speech";
import { ApiError, buildWordSearch, createRng, WORD_SEARCH_LEVELS, type WordSearchRoundCreated } from "@ielts/shared";

import WordSearchRoute from "../app/games/tim-tu";
import { boardMetrics } from "../components/games/word-search-board";
import { findWord, type BoardCell } from "../lib/word-search";

jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock("expo-router", () => ({ Stack: { Screen: () => null }, useRouter: () => ({ back: jest.fn(), replace: jest.fn(), canGoBack: () => true }) }));

const mockApi = { getGameTopics: jest.fn(), startWordSearchRound: jest.fn(), completeRound: jest.fn() };
const mockRefreshXp = jest.fn();
jest.mock("../lib/api", () => ({
  api: {
    getGameTopics: (...args: unknown[]) => mockApi.getGameTopics(...args),
    startWordSearchRound: (...args: unknown[]) => mockApi.startWordSearchRound(...args),
    completeRound: (...args: unknown[]) => mockApi.completeRound(...args),
    getFirstWin: async () => ({ xp: 0, claimed: false }),
  },
}));

let mockUser: { id: string } | null = { id: "u1" };
jest.mock("../lib/session", () => ({
  useSession: () => ({ ready: true, user: mockUser, error: null, busy: false, googleConfigured: false, mockEnabled: false, saveStatus: "idle", pending: 0, savedCount: 0, refreshXp: mockRefreshXp }),
}));

const WORDS = ["house", "water", "money", "apple", "tiger"];
const layout = buildWordSearch(WORDS, 8, createRng(7), WORD_SEARCH_LEVELS.easy.directions)!;
const round: WordSearchRoundCreated = {
  roundId: "r1",
  game: "wordsearch",
  grid: {
    level: "easy",
    size: 8,
    cells: layout.cells,
    words: WORDS,
    entries: WORDS.map((word) => {
      const { row, col } = layout.placements.find((p) => p.word === word)!;
      return { word, meaningVi: `nghĩa ${word}`, exampleEn: `I see the ${word}.`, row, col };
    }),
  },
};
const result = { roundId: "r1", completed: true, wordsDone: 5, wordsTotal: 5, xpEarned: 5, xpAwarded: 5, dailyXpToday: 5, dailyCap: 20 };

const pathOf = (word: string): BoardCell[] => {
  const p = layout.placements.find((x) => x.word === word)!;
  return [...word].map((_, i): BoardCell => [p.row + p.dRow * i, p.col + p.dCol * i]);
};
const at = ([row, col]: BoardCell) => {
  const { padding, cell } = boardMetrics(750, 1334, 8);
  return { nativeEvent: { locationX: padding + (col + 0.5) * cell, locationY: padding + (row + 0.5) * cell } };
};
const touch = async (from: BoardCell, to: BoardCell): Promise<void> => {
  const board = screen.getByTestId("word-search-board");
  await fireEvent(board, "responderGrant", at(from));
  await fireEvent(board, "responderMove", at(to));
  await fireEvent(board, "responderRelease", at(to));
};
const drag = (word: string) => touch(pathOf(word)[0]!, pathOf(word).at(-1)!);
const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const start = async (): Promise<void> => {
  await render(<WordSearchRoute />);
  await wait(0);
  await press("▶ Oánh solo");
  await wait(0);
};
const findAll = async (): Promise<void> => {
  await wait(20000);
  for (const word of WORDS) await drag(word);
  await wait(1500);
};

beforeEach(() => {
  jest.useFakeTimers();
  mockUser = { id: "u1" };
  mockRefreshXp.mockReset();
  mockApi.getGameTopics.mockReset().mockResolvedValue([{ key: "food", count: 12 }, { key: "home", count: 8 }]);
  mockApi.startWordSearchRound.mockReset().mockResolvedValue(round);
  mockApi.completeRound.mockReset().mockResolvedValue(result);
});
afterEach(() => jest.useRealTimers());

describe("findWord", () => {
  const path = pathOf("house");
  it("accepts a word picked from either end, once", () => {
    expect(findWord(round.grid, [], path)?.word).toBe("house");
    expect(findWord(round.grid, [], [...path].reverse())?.word).toBe("house");
    expect(findWord(round.grid, ["house"], path)).toBeNull();
  });
});

describe("Tìm từ", () => {
  it("asks a signed out learner to sign in and calls nothing", async () => {
    mockUser = null;
    await render(<WordSearchRoute />);
    expect(screen.getByText("Đăng nhập để chơi và nhận XP.")).toBeTruthy();
    expect(screen.queryByLabelText("▶ Oánh solo")).toBeNull();
    expect(mockApi.getGameTopics).not.toHaveBeenCalled();
  });

  it("starts a mixed ván from the solo button", async () => {
    await start();
    expect(mockApi.startWordSearchRound).toHaveBeenCalledWith({ level: "easy", topic: null });
  });

  it("starts a ván with the chosen level and topic, showing the topics from the API", async () => {
    await render(<WordSearchRoute />);
    await wait(0);
    expect(screen.getByText("🌈 Trộn tất cả · 20 từ")).toBeTruthy();
    await press("Vừa · 6 từ, Đọc nghĩa, biết chữ đầu. Có thêm đường chéo.");
    await press("Đồ ăn, 12 từ");
    await wait(0);
    expect(mockApi.startWordSearchRound).toHaveBeenCalledWith({ level: "mid", topic: "food" });
  });

  it("finds a word by tapping its two ends and reads it out", async () => {
    await start();
    const path = pathOf("house");
    await touch(path[0]!, path[0]!);
    await touch(path.at(-1)!, path.at(-1)!);
    expect(screen.getByText("1/5")).toBeTruthy();
    expect(screen.getByText("I see the house.")).toBeTruthy();
    expect(Speech.speak).toHaveBeenCalledWith("house", expect.anything());
  });

  it("treats a shaky tap that slides just over the edge of a cell as a tap", async () => {
    await start();
    const { cell } = boardMetrics(750, 1334, 8);
    for (const end of [pathOf("house")[0]!, pathOf("house").at(-1)!]) {
      const board = screen.getByTestId("word-search-board");
      const point = at(end).nativeEvent;
      const over = { nativeEvent: { ...point, locationX: point.locationX + cell * 0.55 } };
      await fireEvent(board, "responderGrant", { nativeEvent: { ...point, locationX: point.locationX + cell * 0.45 } });
      await fireEvent(board, "responderMove", over);
      await fireEvent(board, "responderRelease", over);
    }
    expect(screen.getByText("1/5")).toBeTruthy();
  });

  it("lets a screen reader pick the two ends and hear each clue", async () => {
    await start();
    expect(screen.getByLabelText("Nghĩa: nghĩa house, từ house")).toBeTruthy();
    const path = pathOf("house");
    for (const [row, col] of [path[0]!, path.at(-1)!]) {
      const letter = screen.getByLabelText(`Chữ ${layout.cells[row]![col]}, hàng ${row + 1}, cột ${col + 1}`, { includeHiddenElements: true });
      await fireEvent(letter, "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    }
    expect(screen.getByText("1/5")).toBeTruthy();
  });

  it("sends the found words once when all are found and shows the result", async () => {
    await start();
    await findAll();
    await wait(5000);
    expect(mockApi.completeRound).toHaveBeenCalledTimes(1);
    expect(mockApi.completeRound).toHaveBeenCalledWith("r1", { foundWords: WORDS, durationMs: 20000, tzOffsetMinutes: -new Date().getTimezoneOffset() });
    expect(screen.getByText("Tìm đủ 5 từ")).toBeTruthy();
    expect(screen.getByText("+5 XP (5/20 hôm nay)")).toBeTruthy();
    expect(screen.getByLabelText("3 sao")).toBeTruthy();
    expect(screen.getByText("Dễ · 0:20 · không cần gợi ý")).toBeTruthy();
    expect(screen.getByLabelText("Nghe house")).toBeTruthy();
    expect(mockRefreshXp).toHaveBeenCalledTimes(1);
  });

  it("takes a star off after a hint", async () => {
    await start();
    await press("💡 Gợi ý một từ");
    expect(screen.getByText("Tìm chữ “H” đang nhấp nháy")).toBeTruthy();
    await findAll();
    expect(screen.getByLabelText("2 sao")).toBeTruthy();
  });

  it("retries a failed send with the same round and result", async () => {
    mockApi.completeRound.mockRejectedValueOnce(new TypeError("offline"));
    await start();
    await findAll();
    expect(screen.getByText("Không gửi được kết quả. Kiểm tra mạng rồi thử lại.")).toBeTruthy();
    await press("Thử lại");
    await wait(0);
    expect(mockApi.completeRound).toHaveBeenCalledTimes(2);
    expect(mockApi.completeRound.mock.calls[1]).toEqual(mockApi.completeRound.mock.calls[0]);
    expect(mockApi.startWordSearchRound).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Tìm đủ 5 từ")).toBeTruthy();
  });

  it("offers a new ván when the server refuses the result", async () => {
    mockApi.completeRound.mockRejectedValueOnce(new ApiError(404, "gone"));
    await start();
    await findAll();
    await press("Chơi ván mới");
    await wait(0);
    expect(mockApi.startWordSearchRound).toHaveBeenCalledTimes(2);
  });

  it("says the topic has too few words on a 409 and goes back to choosing", async () => {
    mockApi.startWordSearchRound.mockRejectedValueOnce(new ApiError(409, "few"));
    await start();
    expect(screen.getByText("Chủ đề này chưa đủ từ để chơi.")).toBeTruthy();
    await press("Chọn chủ đề khác");
    expect(screen.getByLabelText("▶ Oánh solo")).toBeTruthy();
  });

  it("can load the topics again after a failure", async () => {
    mockApi.getGameTopics.mockRejectedValueOnce(new TypeError("offline"));
    await render(<WordSearchRoute />);
    await wait(0);
    await press("Thử lại");
    await wait(0);
    expect(screen.getByLabelText("▶ Oánh solo")).toBeTruthy();
  });
});
