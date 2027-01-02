import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { ApiError, type GhepChuPuzzle, type GhepChuRound } from "@ielts/shared";

import GhepChuRoute from "../app/games/ghep-chu";

jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock("expo-router", () => ({ Stack: { Screen: () => null }, useRouter: () => ({ back: jest.fn(), replace: jest.fn(), canGoBack: () => true }) }));

const mockApi = {
  getGhepChuProgress: jest.fn(), claimGhepChuGift: jest.fn(), startGhepChuRound: jest.fn(), checkGhepChuWord: jest.fn(),
  takeGhepChuHint: jest.fn(), revealGhepChuWord: jest.fn(), completeRound: jest.fn(),
  getFirstWin: jest.fn(),
};
const mockRefreshXp = jest.fn();
jest.mock("../lib/api", () => ({
  api: new Proxy({}, { get: (_t, name: string) => (...args: unknown[]) => (mockApi as Record<string, jest.Mock>)[name]!(...args) }),
}));

let mockUser: { id: string } | null = { id: "u1" };
jest.mock("../lib/session", () => ({
  useSession: () => ({ ready: true, user: mockUser, error: null, busy: false, googleConfigured: false, mockEnabled: false, saveStatus: "idle", pending: 0, savedCount: 0, refreshXp: mockRefreshXp }),
}));

const puzzle = (word: string, meaningVi: string): GhepChuPuzzle => ({
  wordId: word, word, meaningVi, pos: "n", topic: "animals", exampleEn: `A ${word}.`, maxHints: 1, length: word.length,
  slots: [word[0]!, ...[...word.slice(1)].map(() => null)], tiles: [...word.slice(1), "q", "z"],
});
const round: GhepChuRound = { roundId: "r1", game: "ghepchu", hints: 5, puzzles: [puzzle("cat", "con mèo"), puzzle("dog", "con chó")] };
const progress = { hints: 5, hintCap: 10, giftAvailable: true, topics: [{ key: "animals", total: 12, learned: 3, stars: 2 }] };
const checked = (over: object = {}) => ({ correct: true, wrongCount: 0, canReveal: false, streak: 1, hints: 5, added: 0, ...over });
const result = {
  roundId: "r1", completed: true, wordsDone: 2, wordsTotal: 2, xpEarned: 2, xpAwarded: 2, dailyXpToday: 2, dailyCap: 20,
  ghepchu: { stars: 2, hints: 6, added: 1, words: [{ wordId: "cat", outcome: "helped" }, { wordId: "dog", outcome: "clean" }] },
};

const wait = () => act(async () => { await Promise.resolve(); });
const press = async (label: string) => { await fireEvent.press(screen.getAllByLabelText(label)[0]!); await wait(); };
const spell = async (letters: string) => { for (const letter of letters) await press(`Chọn chữ ${letter}`); };
const open = async () => { await render(<GhepChuRoute />); await wait(); };
const start = async () => { await open(); await press("▶ Oánh solo"); };

beforeEach(() => {
  mockUser = { id: "u1" };
  for (const mock of Object.values(mockApi)) mock.mockReset();
  mockRefreshXp.mockReset();
  mockApi.getFirstWin.mockResolvedValue({ xp: 0, claimed: false });
  mockApi.getGhepChuProgress.mockResolvedValue(progress);
  mockApi.startGhepChuRound.mockResolvedValue(round);
  mockApi.checkGhepChuWord.mockResolvedValue(checked());
  mockApi.completeRound.mockResolvedValue(result);
});

describe("ghép chữ screen", () => {
  it("asks a signed-out learner to log in", async () => {
    mockUser = null;
    await open();
    expect(screen.getByText("Đăng nhập để chơi và nhận XP.")).toBeTruthy();
    expect(mockApi.getGhepChuProgress).not.toHaveBeenCalled();
  });

  it("shows stars and learned words, and takes the gift once", async () => {
    await open();
    expect(screen.getByLabelText("Con vật, 2 sao, đã học 3 trên 12 từ")).toBeTruthy();
    mockApi.claimGhepChuGift.mockResolvedValue({ hints: 8, added: 3 });
    mockApi.getGhepChuProgress.mockResolvedValue({ ...progress, hints: 8, giftAvailable: false });
    await press("Nhận quà hôm nay");
    expect(mockApi.claimGhepChuGift).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText("Nhận quà hôm nay")).toBeNull();
    expect(screen.getByText("+3 💡 quà hôm nay")).toBeTruthy();
  });

  it("deals the chosen size and topic", async () => {
    await open();
    await press("15 từ");
    await press("Con vật, 2 sao, đã học 3 trên 12 từ");
    expect(mockApi.startGhepChuRound).toHaveBeenCalledWith({ size: 15, topic: "animals" });
  });

  it("checks a full word once and moves on", async () => {
    await start();
    await spell("at");
    expect(mockApi.checkGhepChuWord).toHaveBeenCalledTimes(1);
    expect(mockApi.checkGhepChuWord).toHaveBeenCalledWith("r1", { index: 0, letters: ["a", "t"], attempt: 1 });
    await press("Trồng cây tiếp theo");
    expect(screen.getByText("con chó")).toBeTruthy();
  });

  it("keeps the right letters after a wrong try and offers the answer after two", async () => {
    mockApi.checkGhepChuWord.mockResolvedValueOnce(checked({ correct: false, wrongCount: 1 })).mockResolvedValueOnce(checked({ correct: false, wrongCount: 2, canReveal: true }));
    await start();
    await spell("aq");
    expect(screen.queryByLabelText("Xem đáp án")).toBeNull();
    await press("Giữ chữ đúng, thử lại");
    expect(screen.getByLabelText("Ô 2: a")).toBeTruthy();
    expect(screen.getByLabelText("Ô trống 3")).toBeTruthy();
    await spell("z");
    await press("Xem đáp án");
    expect(mockApi.revealGhepChuWord).toHaveBeenCalledWith("r1", 0);
    expect(screen.getByLabelText("Trồng cây tiếp theo")).toBeTruthy();
  });

  it("opens the hint sheet instead of asking when the bag is empty", async () => {
    mockApi.startGhepChuRound.mockResolvedValue({ ...round, hints: 0 });
    await start();
    await press("Hết gợi ý");
    expect(screen.getByText("💡 Bạn có 0/10 gợi ý")).toBeTruthy();
    expect(mockApi.takeGhepChuHint).not.toHaveBeenCalled();
  });

  it("resends the same hint after a network failure, charging once", async () => {
    mockApi.takeGhepChuHint.mockRejectedValueOnce(new TypeError("offline")).mockResolvedValueOnce({ position: 1, letter: "a", hints: 4, used: 1, max: 1 });
    await start();
    await press("Mở 1 chữ");
    expect(screen.queryByLabelText("Xem đáp án")).toBeNull();
    await press("Thử lại");
    expect(mockApi.takeGhepChuHint.mock.calls.map((c) => c[1].use)).toEqual([1, 1]);
    expect(screen.getByLabelText("Ô 2: a")).toBeTruthy();
    expect(screen.getByLabelText("Kho gợi ý: 4")).toBeTruthy();
  });

  it("does not let the board change while a check waits to be resent", async () => {
    mockApi.checkGhepChuWord.mockRejectedValueOnce(new TypeError("offline"));
    await start();
    await spell("at");
    await press("Ô 3: t");
    expect(screen.getByLabelText("Ô 3: t")).toBeTruthy();
    await press("Thử lại");
    expect(mockApi.checkGhepChuWord.mock.calls.map((c) => c[1].attempt)).toEqual([1, 1]);
  });

  it("sends the ván, shows the garden result and reviews the weak words", async () => {
    await start();
    await spell("at");
    await press("Trồng cây tiếp theo");
    await spell("og");
    await press("Xem khu vườn");
    expect(mockApi.completeRound).toHaveBeenCalledWith("r1", expect.objectContaining({ durationMs: expect.any(Number) }));
    expect(screen.getByLabelText("2 sao")).toBeTruthy();
    expect(mockRefreshXp).toHaveBeenCalledTimes(1);
    await press("Ôn 1 từ");
    expect(mockApi.startGhepChuRound).toHaveBeenLastCalledWith({ reviewOf: "r1" });
  });

  it("leaves the ván when the server refuses it", async () => {
    mockApi.checkGhepChuWord.mockRejectedValue(new ApiError(404, "gone"));
    await start();
    await spell("at");
    expect(screen.getByText("Ván này không còn chơi tiếp được.")).toBeTruthy();
  });

  const signOutAndIn = async (id: string) => {
    mockUser = null;
    await screen.rerender(<GhepChuRoute />);
    mockUser = { id };
    await screen.rerender(<GhepChuRoute />);
    await wait();
  };

  it("keeps an unsent result for the same learner who signs in again", async () => {
    mockApi.completeRound.mockRejectedValueOnce(new ApiError(401, "expired"));
    await start();
    await spell("at");
    await press("Trồng cây tiếp theo");
    await spell("og");
    await press("Xem khu vườn");
    await signOutAndIn("u1");
    await press("Thử lại");
    expect(screen.getByLabelText("2 sao")).toBeTruthy();
    expect(mockRefreshXp).toHaveBeenCalledTimes(1);
  });

  it("goes back to the map after a sign-out mid-game, or for another learner", async () => {
    await start();
    await signOutAndIn("u1");
    expect(screen.getByLabelText("▶ Oánh solo")).toBeTruthy();
    await signOutAndIn("u2");
    expect(mockApi.getGhepChuProgress).toHaveBeenCalledTimes(3);
  });

  it("keeps letter sizes fixed so long words fit", async () => {
    await start();
    expect(screen.getByText("A").props.allowFontScaling).toBe(false);
    expect(screen.getByText("C").props.allowFontScaling).toBe(false);
  });

  it("says what each helper costs", async () => {
    mockApi.takeGhepChuHint.mockResolvedValue({ position: 1, letter: "a", hints: 4, used: 1, max: 1 });
    mockApi.checkGhepChuWord.mockResolvedValue(checked({ correct: false, wrongCount: 2, canReveal: true }));
    await start();
    expect(screen.getAllByText("Miễn phí")).toHaveLength(2);
    expect(screen.getByText("Còn 1 lần")).toBeTruthy();
    await press("Mở 1 chữ");
    expect(screen.getByText("Phần còn lại tự ghép")).toBeTruthy();
    await spell("q");
    expect(screen.getByText("Từ này không có XP")).toBeTruthy();
  });

  it("tells a screen reader which size is chosen", async () => {
    await open();
    await press("15 từ");
    expect(screen.getByLabelText("15 từ").props.accessibilityState.selected).toBe(true);
    expect(screen.getByLabelText("10 từ").props.accessibilityState.selected).toBe(false);
  });

  it("offers the map when a ván cannot be dealt", async () => {
    mockApi.startGhepChuRound.mockRejectedValue(new ApiError(404, "gone"));
    await start();
    await press("Về bản đồ");
    expect(screen.getByLabelText("▶ Oánh solo")).toBeTruthy();
  });

  it("puts the letters on top and the meaning just above the helpers", async () => {
    await start();
    const tree = JSON.stringify(screen.toJSON());
    const order = ["3 chữ cái", "Ô trống 2", "Chọn chữ a", "Cây 1:", "con mèo", "Mở 1 chữ"].map((text) => tree.indexOf(text));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});
