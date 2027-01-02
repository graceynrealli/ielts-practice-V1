import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { BanChuResult, DuelRoomView, DuelSession, MemoryGameState, RoundResult } from "@ielts/shared";

import MemoryScreen from "../app/games/memory";
import { StartSheet, ResultSheet } from "../components/games/ban-chu/sheets";
import { ResultShell } from "../components/games/duel/result-shell";
import { EndScreen } from "../components/games/ghepchu/end-screen";
import { MapScreen } from "../components/games/ghepchu/map-screen";
import { MemoryResult } from "../components/games/memory-game";
import { MemoryStart } from "../components/games/memory-start";
import { WordSearchHome, WordSearchResult } from "../components/games/word-search-screens";
import { XpCard } from "../components/me/xp-card";
import { loadXp, type MeApi } from "../lib/me-data";
import { memoryStore } from "./helpers";

const mockGetFirstWin = jest.fn();
const mockStartMemory = jest.fn();
const mockComplete = jest.fn();
const mockRefreshXp = jest.fn();
let mockUser: { id: string } | null = { id: "u1" };
let mockSavedCount = 0;
jest.mock("../lib/api", () => ({
  api: {
    getFirstWin: () => mockGetFirstWin(),
    startMemoryRound: () => mockStartMemory(),
    completeRound: () => mockComplete(),
  },
}));
jest.mock("../lib/session", () => ({ useSession: () => ({ ready: true, user: mockUser, savedCount: mockSavedCount, refreshXp: mockRefreshXp }) }));
jest.mock("expo-router", () => ({ Stack: { Screen: () => null }, useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));
jest.mock("../components/games/duel/entry", () => ({ DuelEntry: () => null }));
// The board has its own tests; here a press ends the ván.
jest.mock("../components/games/memory-game", () => {
  const actual = jest.requireActual("../components/games/memory-game");
  const { Pressable: P, Text: T } = jest.requireActual("react-native");
  return {
    ...actual,
    MemoryGame: ({ onFinish }: { onFinish: (end: object) => void }) => (
      <P onPress={() => onFinish({ matched: [], moves: 0, score: 0, bestStreak: 0, boards: [], missed: [] })}><T>Kết thúc ván</T></P>
    ),
  };
});

beforeEach(() => {
  mockUser = { id: "u1" };
  mockSavedCount = 0;
  mockGetFirstWin.mockReset().mockResolvedValue({ xp: 7, claimed: false });
  mockStartMemory.mockReset();
  mockComplete.mockReset();
  mockRefreshXp.mockReset();
});

const settle = () => act(async () => undefined);
const nothing = () => undefined;

const starts = {
  "Lật thẻ": () => <MemoryStart onStart={nothing} onExit={nothing} />,
  "Tìm từ": () => <WordSearchHome topics={[]} level="easy" onLevel={nothing} onStart={nothing} onClose={nothing} />,
  "Ghép chữ": () => <MapScreen progress={{ topics: [], hints: 0, hintCap: 10, giftAvailable: false }} size={10} notice={null} onSize={nothing} onStart={nothing} onGift={nothing} onHints={nothing} onClose={nothing} />,
  "Bắn chữ": () => <StartSheet busy={false} onStart={nothing} onExit={nothing} />,
};

describe.each(Object.entries(starts))("first ván line before %s (AC21, AC22)", (_name, Start) => {
  it("offers the configured bonus", async () => {
    await render(<Start />);
    await settle();
    expect(screen.getByText("Ván đầu hôm nay: thưởng +7 XP")).toBeTruthy();
    expect(screen.getByText(/Chơi để nhận XP/)).toBeTruthy();
  });

  it("says it has been received", async () => {
    mockGetFirstWin.mockResolvedValue({ xp: 7, claimed: true });
    await render(<Start />);
    await settle();
    expect(screen.getByText("Đã nhận thưởng ván đầu hôm nay")).toBeTruthy();
  });

  it.each([
    ["switched off", () => mockGetFirstWin.mockResolvedValue({ xp: 0, claimed: false })],
    ["an old API (404)", () => mockGetFirstWin.mockRejectedValue(Object.assign(new Error("x"), { status: 404 }))],
    ["a guest", () => { mockUser = null; }],
  ])("keeps only today's line: %s", async (_case, arrange) => {
    arrange();
    await render(<Start />);
    await settle();
    expect(screen.queryByText(/ván đầu/i)).toBeNull();
    expect(screen.getByText(/Chơi để nhận XP/)).toBeTruthy();
    if (!mockUser) expect(mockGetFirstWin).not.toHaveBeenCalled();
  });
});

it("asks again after a result changed the learner's XP (a duel pushed over the start screen)", async () => {
  const view = await render(<MemoryStart onStart={nothing} onExit={nothing} />);
  await settle();
  mockGetFirstWin.mockResolvedValue({ xp: 7, claimed: true });
  mockSavedCount = 1;
  await view.rerender(<MemoryStart onStart={nothing} onExit={nothing} />);
  await settle();
  expect(screen.getByText("Đã nhận thưởng ván đầu hôm nay")).toBeTruthy();
});

const round = (over: Partial<RoundResult> = {}): RoundResult => ({ roundId: "r", xpEarned: 2, xpAwarded: 2, dailyXpToday: 2, dailyCap: 20, ...over }) as RoundResult;
const banChu = (over: Partial<BanChuResult> = {}): BanChuResult => ({ roundId: "r", wordsCounted: 5, xpEarned: 5, xpAwarded: 5, xpMaxPerRound: 8, dailyXpToday: 5, dailyCap: 20, ...over });
const end = { matched: [], score: 0, bestStreak: 0, boards: [], missed: [] } as unknown as MemoryGameState;
const over = { phase: "over", lives: 0, score: 0, hits: 0, shots: 0, bestCombo: 0, missed: [] } as never;

const results = {
  "Lật thẻ": (bonus?: number) => <MemoryResult end={end} result={round(bonus === undefined ? {} : { xpBonus: bonus })} onAgain={nothing} onExit={nothing} />,
  "Tìm từ": (bonus?: number) => <WordSearchResult round={{ level: "easy", entries: [] } as never} summary={{ helped: [], seconds: 1, foundWords: [], durationMs: 1 }} result={round(bonus === undefined ? {} : { xpBonus: bonus })} onAgain={nothing} onChange={nothing} />,
  "Ghép chữ": (bonus?: number) => <EndScreen result={round(bonus === undefined ? {} : { xpBonus: bonus })} puzzles={[]} isReview={false} onReview={nothing} onNewRound={nothing} onMap={nothing} />,
  "Bắn chữ": (bonus?: number) => <ResultSheet state={over} saving={{ kind: "saved", result: banChu(bonus === undefined ? {} : { xpBonus: bonus }) }} onAgain={nothing} onExit={nothing} />,
};

describe.each(Object.entries(results))("bonus line after %s (AC23)", (_name, result) => {
  it("shows the XP really added", async () => {
    await render(result(3));
    expect(screen.getByText("Thưởng ván đầu ngày +3 XP")).toBeTruthy();
  });

  it.each([["no bonus", 0], ["an old API", undefined]])("has no line: %s", async (_case, bonus) => {
    await render(result(bonus));
    expect(screen.queryByText(/Thưởng ván đầu/)).toBeNull();
  });
});

it("Bắn chữ with a cap of 0 draws no XP bar", async () => {
  await render(<ResultSheet state={over} saving={{ kind: "saved", result: banChu({ xpAwarded: 0, xpEarned: 0, dailyXpToday: 0, dailyCap: 0 }) }} onAgain={nothing} onExit={nothing} />);
  expect(screen.queryByTestId("daily-xp-bar")).toBeNull();
});

const duelView = (result: object): DuelRoomView =>
  ({
    code: "ABCDEF", game: "memory", you: 1,
    players: [{ seat: 1, nickname: "Tôi", connected: true, ready: false, graceEndsAt: null }, { seat: 2, nickname: "Bình", connected: true, ready: false, graceEndsAt: null }],
    match: { matchId: "m1", result: { winnerSeat: 1, endReason: "finished", xpAwarded: 2, dailyXpToday: 2, dailyCap: 20, ...result } },
  }) as unknown as DuelRoomView;
const shell = (result: object) => <ResultShell view={duelView(result)} session={{} as DuelSession<DuelRoomView>} offline={false} onLeave={nothing} cancelledText="Hủy" finishedText="Xong" />;
const CAPPED = "Hôm nay bạn đã đạt trần XP từ game.";

describe("duel result", () => {
  it("adds the bonus line and reloads the XP", async () => {
    await render(shell({ xpBonus: 5 }));
    expect(screen.getByText("Thưởng ván đầu ngày +5 XP")).toBeTruthy();
    expect(mockRefreshXp).toHaveBeenCalledTimes(1);
  });

  it("waits for the XP to be written before reloading it", async () => {
    const view = await render(shell({ xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 }));
    expect(mockRefreshXp).not.toHaveBeenCalled();
    await view.rerender(shell({}));
    expect(mockRefreshXp).toHaveBeenCalledTimes(1);
  });

  it("says the cap was reached from capReached, else from the numbers of an old API (AC24)", async () => {
    const view = await render(shell({ capReached: true, dailyXpToday: 0, dailyCap: 1 }));
    expect(screen.getByText(CAPPED)).toBeTruthy();
    await view.rerender(shell({}));
    expect(screen.queryByText(CAPPED)).toBeNull();
    await view.rerender(shell({ dailyXpToday: 20 }));
    expect(screen.getByText(CAPPED)).toBeTruthy();
  });
});

it("reloads the XP when a solo ván is counted (AC29)", async () => {
  mockStartMemory.mockResolvedValue({ roundId: "r", boards: [] });
  mockComplete.mockResolvedValue(round());
  await render(<MemoryScreen />);
  await settle();
  await act(async () => { await fireEvent.press(screen.getByText("Kết thúc ván")); });
  expect(mockRefreshXp).toHaveBeenCalledTimes(1);
});

describe("Game XP on Của tôi (AC30)", () => {
  const levels = { easy: 0, medium: 0, hard: 0 };
  const stats = (over: object) => ({ getStats: jest.fn().mockResolvedValue({ totalXp: 9, xpByDifficulty: levels, ...over }) }) as unknown as MeApi;

  it("is listed when the learner only has game XP", async () => {
    await render(<XpCard xp={{ total: 9, byDifficulty: levels, gameXp: 9 }} guest={false} />);
    expect(screen.getByLabelText("Game: 9 điểm XP")).toBeTruthy();
    expect(screen.queryByText(/để nhận XP/)).toBeNull();
  });

  it("is hidden while the API sends none", async () => {
    await render(<XpCard xp={{ total: 9, byDifficulty: levels }} guest={false} />);
    expect(screen.queryByText("Game")).toBeNull();
  });

  it("is read from the stats and remembered for offline", async () => {
    const store = memoryStore();
    expect((await loadXp("server", store, stats({ gameXp: 9 }), "u1")).gameXp).toBe(9);
    const offline = { getStats: jest.fn().mockRejectedValue(new Error("offline")) } as unknown as MeApi;
    expect((await loadXp("server", store, offline, "u1")).gameXp).toBe(9);
  });
});
