// @vitest-environment jsdom
import { BAN_CHU, createBanChuGame, createRng, initialMemoryGame, quitGame, type BanChuResult, type BanChuState, type DuelRoomView, type DuelSession, type RoundResult } from "@ielts/shared";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isSignedIn } from "../../lib/session";
import { refreshActivity } from "../../lib/use-activity";
import { BanChuGame } from "./ban-chu/ban-chu-game";
import { EndScreen as BanChuEnd } from "./ban-chu/screens";
import { ResultShell } from "./duel/result-shell";
import { EndScreen as GhepChuEnd } from "./ghepchu/end-screen";
import { MemoryResult } from "./memory-screens";
import { RoundRunner } from "./round-runner";
import { Reward } from "./start/start-screen";
import { WordSearchResult } from "./wordsearch-screens";

/** The first-ván bonus on the screens before and after a ván (FEAT-032 AC21-AC24, AC29). */

vi.mock("../../lib/session", () => ({ isSignedIn: vi.fn() }));
vi.mock("../../lib/use-activity", () => ({ refreshActivity: vi.fn() }));
vi.mock("../../lib/sound", () => ({ playSound: vi.fn(), preloadSounds: vi.fn() }));

const BONUS = "Thưởng ván đầu ngày +5 XP";
const fetchMock = vi.fn();
const reply = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });
const nothing = () => undefined;

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.mocked(isSignedIn).mockResolvedValue(true);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  fetchMock.mockReset();
  window.localStorage.clear();
});

const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 0)); });

describe("the line before a ván", () => {
  const show = async () => {
    render(createElement(Reward));
    await settle();
  };
  const lines = () => [...document.querySelectorAll(".gc-reward")].map((p) => p.textContent);
  const current = "⭐ Chơi để nhận XP và sao";

  it("offers the configured bonus while it is not claimed", async () => {
    fetchMock.mockResolvedValue(reply({ xp: 7, claimed: false }));
    await show();
    expect(lines()).toEqual([current, "Ván đầu hôm nay: thưởng +7 XP"]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/games/first-win");
  });
  it("says it is claimed", async () => {
    fetchMock.mockResolvedValue(reply({ xp: 5, claimed: true }));
    await show();
    expect(lines()).toEqual([current, "Đã nhận thưởng ván đầu hôm nay"]);
  });
  it.each([
    ["the bonus is off", reply({ xp: 0, claimed: false })],
    ["the API is older", reply({}, 404)],
    ["the API fails", reply({}, 500)],
    ["the answer is not the expected one", reply({ claimed: false })],
  ])("keeps only the current line when %s", async (_name, answer) => {
    fetchMock.mockResolvedValue(answer);
    await show();
    expect(lines()).toEqual([current]);
  });
  it("does not ask for a guest", async () => {
    vi.mocked(isSignedIn).mockResolvedValue(false);
    await show();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(lines()).toEqual([current]);
  });
});

const round = (over: Partial<RoundResult> = {}): RoundResult => ({ roundId: "r", completed: true, wordsDone: 4, wordsTotal: 4, xpEarned: 1, xpAwarded: 1, dailyXpToday: 1, dailyCap: 20, ...over });
const banChu = (over: Partial<BanChuResult> = {}): BanChuResult => ({ roundId: "r", wordsCounted: 5, xpEarned: 5, xpAwarded: 5, xpMaxPerRound: 8, dailyXpToday: 5, dailyCap: 20, ...over });
const banChuWords = Array.from({ length: BAN_CHU.words.batch }, (_, i) => ({ id: `w${i}`, word: `word${String.fromCharCode(97 + (i % 26), 97 + Math.floor(i / 26))}`, meaningVi: `nghĩa ${i}` }));
const banChuState: BanChuState = quitGame(createBanChuGame(banChuWords, createRng(1)));

const RESULT_SCREENS: [string, (xpBonus: number | undefined) => void][] = [
  ["Lật thẻ", (xpBonus) => render(createElement(MemoryResult, { state: initialMemoryGame([]), result: round({ xpBonus }), onAgain: nothing }))],
  ["Tìm từ", (xpBonus) => render(createElement(WordSearchResult, { level: "easy", entries: [], helped: [], seconds: 1, result: round({ xpBonus }), onAgain: nothing, onExit: nothing }))],
  ["Ghép chữ", (xpBonus) => render(createElement(GhepChuEnd, { result: round({ xpBonus }), puzzles: [], isReview: false, onExit: nothing, onReview: nothing, onNewRound: nothing }))],
  ["Bắn chữ", (xpBonus) => render(createElement(BanChuEnd, { state: banChuState, saving: { kind: "saved", result: banChu({ xpBonus }) }, onAgain: nothing }))],
];

describe.each(RESULT_SCREENS)("the %s result", (_name, show) => {
  it("has its own line for the bonus", () => {
    show(5);
    expect(screen.getByText(BONUS)).toBeTruthy();
  });
  it.each([0, undefined])("has no such line when the bonus is %s", (xpBonus) => {
    show(xpBonus);
    expect(screen.queryByText(/Thưởng ván đầu ngày/)).toBeNull();
  });
});

describe.each(["ghepchu", "memory", "wordsearch"] as const)("the %s duel result", (game) => {
  const show = (result: object, status = "completed") => render(createElement(ResultShell, {
    view: {
      game, you: 0, players: [{ seat: 0, nickname: "A", score: 3, connected: true }, { seat: 1, nickname: "B", score: 1, connected: true }],
      match: { matchId: "m", status, result: { winnerSeat: 0, endReason: "finished", xpAwarded: 3, dailyXpToday: 3, dailyCap: 20, ...result } },
    } as unknown as DuelRoomView,
    session: {} as DuelSession<DuelRoomView>, online: true, onLeave: nothing, onWaitingRoom: nothing,
  }));

  it("has its own line for the bonus and reloads the XP numbers", () => {
    show({ xpBonus: 5 });
    expect(screen.getByText(BONUS)).toBeTruthy();
    expect(refreshActivity).toHaveBeenCalledOnce();
  });
  it("has no bonus line without a bonus", () => {
    show({ xpBonus: 0 });
    expect(screen.queryByText(/Thưởng ván đầu ngày/)).toBeNull();
  });
  it("waits for the XP to be written before reloading", () => {
    show({ xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 });
    expect(refreshActivity).not.toHaveBeenCalled();
  });
  it("has neither for a cancelled match", () => {
    show({ xpBonus: 5 }, "cancelled");
    expect(screen.queryByText(/Thưởng ván đầu ngày/)).toBeNull();
    expect(refreshActivity).not.toHaveBeenCalled();
  });
});

describe("the shared result of a ván", () => {
  const play = async (result: RoundResult) => {
    fetchMock.mockImplementation(async (path: string) =>
      reply(path.endsWith("/complete") ? result : { roundId: "r", game: "memory", boards: [], style: "cards" }));
    render(createElement(RoundRunner, {
      game: "memory", title: "Lật thẻ",
      render: ({ finish }) => createElement("button", { onClick: () => void finish({}) }, "end"),
    }));
    fireEvent.click(await screen.findByRole("button", { name: "end" }));
    return screen.findByRole("progressbar");
  };

  it("shows the bonus and reloads the XP numbers", async () => {
    await play(round({ xpBonus: 5 }));
    expect(screen.getByText(BONUS)).toBeTruthy();
    expect(refreshActivity).toHaveBeenCalledOnce();
  });
  it("draws an empty bar for a cap of 0", async () => {
    const bar = await play(round({ xpEarned: 1, xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 }));
    expect(bar.querySelector("span")?.style.width).toBe("0%");
  });
});

describe("Bắn chữ", () => {
  it("reloads the XP numbers once the result is saved", async () => {
    fetchMock.mockImplementation(async (path: string) => reply(path.endsWith("/complete") ? banChu({ xpBonus: 5 }) : { roundId: "00000000-0000-4000-8000-000000000000", game: "banchu", words: banChuWords }));
    render(createElement(BanChuGame));
    fireEvent.click(screen.getByRole("button", { name: /Oánh solo/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Thoát" }));
    fireEvent.click(screen.getByRole("button", { name: "Kết thúc" }));
    expect(await screen.findByText(BONUS)).toBeTruthy();
    await waitFor(() => expect(refreshActivity).toHaveBeenCalledOnce());
  });
});
