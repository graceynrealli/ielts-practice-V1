// @vitest-environment jsdom
import { MEMORY_STYLES, type DuelSession, type MemoryCardView, type MemoryDuelView } from "@ielts/shared";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DuelMatchProps } from "../duel/types";
import { memoryDuelUi } from "./index";
import { MatchScreen } from "./match-screen";

vi.mock("../../../lib/sound", () => ({ playSound: vi.fn(), preloadSounds: vi.fn() }));
vi.mock("../../../lib/speak", () => ({ speak: vi.fn() }));

type Match = NonNullable<MemoryDuelView["match"]>;
type Player = MemoryDuelView["players"][number];

const inSeconds = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();
const down = (): MemoryCardView[] => Array.from({ length: 16 }, (_, position) => ({ position, state: "down" as const }));
const cards = (over: Record<number, MemoryCardView> = {}) => down().map((card) => over[card.position] ?? card);
const up = (position: number, text: string): MemoryCardView => ({ position, state: "up", side: "word", text });
const taken = (position: number, text: string, takenBy: 0 | 1): MemoryCardView => ({ position, state: "taken", side: "word", text, takenBy });

const player = (seat: 0 | 1, over: Partial<Player> = {}): Player => ({
  seat, nickname: seat ? "Lá 2222" : "Mầm 1111", owner: seat === 0, ready: false, connected: true, graceEndsAt: null, score: 0, ...over,
});
const match = (over: Partial<Match> = {}): Match => ({
  matchId: "m1", status: "in_progress", style: "cards", turn: 1, turnSeat: 0, phase: "turn", deadlineAt: inSeconds(12), cards: cards(), result: null, ...over,
});
const view = (over: Partial<Match> = {}, players = [player(0), player(1)]): MemoryDuelView => ({
  game: "memory", version: 1, serverNow: new Date().toISOString(), you: 0, roomId: "r1", code: "K7M2QX", roomStatus: "in_match", settings: { topic: null }, players, match: match(over),
});

const move = vi.fn();
const onAskLeave = vi.fn();
const session = { move } as unknown as DuelSession<MemoryDuelView>;
const props = (state: MemoryDuelView, over: Partial<DuelMatchProps<MemoryDuelView>> = {}): DuelMatchProps<MemoryDuelView> => ({
  view: state, session, clockOffset: 0, online: true, onLeave: () => undefined, onAskLeave, dialog: null, onWaitingRoom: () => undefined, ...over,
});
const show = (state: MemoryDuelView, over: Partial<DuelMatchProps<MemoryDuelView>> = {}) => render(createElement(MatchScreen, props(state, over)));
const card = (n: number) => screen.getByRole("button", { name: new RegExp(`^Thẻ ${n}(,|:)`) });
const tap = async (element: Element) => { await act(async () => { fireEvent.click(element); }); };

// jsdom has no matchMedia, which the confetti asks about reduced motion.
beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: false })));
afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
  move.mockReset();
  onAskLeave.mockReset();
});

describe("the board of a running match", () => {
  it("shows whose turn it is, the time left and both pair counts", () => {
    show(view({}, [player(0, { score: 2 }), player(1, { score: 1 })]));
    expect(screen.getByText("Lượt của bạn")).toBeTruthy();
    expect(screen.getByRole("timer", { name: "Còn 12 giây" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Số cặp: bạn 2, Lá 2222 1" })).toBeTruthy();
    expect(screen.getByText("Còn 8 cặp")).toBeTruthy();
  });

  it("names the opponent on their turn", () => {
    show(view({ turnSeat: 1 }));
    expect(screen.getByText("Lượt của Lá 2222")).toBeTruthy();
    expect(screen.getByText(/Nhìn kỹ thẻ Lá 2222 lật/)).toBeTruthy();
  });

  it("draws 16 backs while the cards have not arrived", () => {
    show(view({ cards: [] }));
    expect(screen.getAllByRole("button", { name: /đang úp/ })).toHaveLength(16);
  });

  it.each(MEMORY_STYLES)("draws the %s look", (style) => {
    const { container } = show(view({ style }));
    expect(container.querySelector(`.mm-board[data-style="${style}"]`)).toBeTruthy();
    expect(container.querySelectorAll(".mm-card")).toHaveLength(16);
  });

  it("says who took a pair in words, not only by colour, and reads it out", () => {
    show(view({ cards: cards({ 0: taken(0, "lemon", 0), 1: taken(1, "bread", 1), 2: up(2, "milk") }) }));
    expect(card(1).getAttribute("aria-label")).toBe("Thẻ 1: lemon, bạn đã lấy");
    expect(card(1).textContent).toContain("Bạn");
    expect(card(2).getAttribute("aria-label")).toBe("Thẻ 2: bread, Lá 2222 đã lấy");
    expect(card(2).textContent).toContain("Bạn kia");
    expect(card(3).getAttribute("aria-label")).toBe("Thẻ 3: milk");
    expect(screen.getByText("Còn 7 cặp")).toBeTruthy();
  });

  it("reads out each card that turns face up, the opponent's too, apart from the turn line", () => {
    const state = (over: Partial<Match>) => createElement(MatchScreen, props(view({ turnSeat: 1, ...over })));
    const screenNow = show(view({ turnSeat: 1, cards: cards({ 0: taken(0, "lemon", 0) }) }));
    const said = () => screenNow.container.querySelector('.gcm-sr[aria-live="polite"]')?.textContent;
    // Nothing that was already face up on arrival.
    expect(said()).toBe("");
    screenNow.rerender(state({ cards: cards({ 0: taken(0, "lemon", 0), 4: up(4, "apple") }) }));
    expect(said()).toBe("Thẻ 5: apple");
    screenNow.rerender(state({ phase: "show", cards: cards({ 0: taken(0, "lemon", 0), 4: up(4, "apple"), 5: up(5, "milk") }) }));
    expect(said()).toBe("Thẻ 6: milk");
    screenNow.rerender(state({ turn: 2, turnSeat: 0, cards: cards({ 0: taken(0, "lemon", 0) }) }));
    expect(said()).toBe("");
    // A hit: the second card goes straight from down to taken.
    screenNow.rerender(state({ turn: 3, cards: cards({ 0: taken(0, "lemon", 0), 4: taken(4, "apple", 1), 5: taken(5, "quả táo", 1) }) }));
    expect(said()).toBe("Thẻ 5: apple. Thẻ 6: quả táo");
  });

  it("drops the text of a card that turned back down once it has turned", () => {
    vi.useFakeTimers();
    const screenNow = show(view({ cards: cards({ 4: up(4, "apple") }) }));
    screenNow.rerender(createElement(MatchScreen, props(view({ turn: 2, turnSeat: 1 }))));
    // Still there while the card turns.
    expect(card(5).textContent).toBe("apple");
    act(() => { vi.advanceTimersByTime(400); });
    expect(screenNow.container.textContent).not.toContain("apple");
    vi.useRealTimers();
  });

  it("flips with a key that carries the turn", async () => {
    move.mockResolvedValue({ ok: true });
    show(view({ turn: 3 }));
    await tap(card(5));
    expect(move).toHaveBeenCalledWith("duel:flip", "3:4", { turn: 3, position: 4 });
  });

  it("can be played from the keyboard: every card is a focusable button", () => {
    show(view());
    for (let n = 1; n <= 16; n += 1) {
      const button = card(n) as HTMLButtonElement;
      expect([button.tagName, button.disabled, button.tabIndex]).toEqual(["BUTTON", false, 0]);
    }
  });

  it("sends nothing for a third card, a face-up card, the opponent's turn, offline, time up or the 2 second look", async () => {
    move.mockReturnValue(new Promise(() => undefined));
    const screenNow = show(view());
    await tap(card(1));
    await tap(card(2));
    await tap(card(3));
    expect(move).toHaveBeenCalledTimes(2);
    move.mockClear();
    const cases: [MemoryDuelView, boolean][] = [
      [view({ turn: 2, cards: cards({ 0: up(0, "lemon") }) }), true],
      [view({ turn: 4, turnSeat: 1 }), true],
      [view({ turn: 5 }), false],
      [view({ turn: 6, deadlineAt: inSeconds(0) }), true],
      [view({ turn: 7, phase: "show" }), true],
    ];
    for (const [state, online] of cases) {
      screenNow.rerender(createElement(MatchScreen, props(state, { online })));
      await tap(card(1));
    }
    expect(move).not.toHaveBeenCalled();
  });

  it("says the hit keeps the turn, only when the next turn is still the same player's", () => {
    const screenNow = show(view({ turn: 1 }));
    screenNow.rerender(createElement(MatchScreen, props(view({ turn: 2 }))));
    expect(screen.getByText("Trúng cặp! Bạn lật tiếp")).toBeTruthy();
    screenNow.rerender(createElement(MatchScreen, props(view({ turn: 3, turnSeat: 1 }))));
    expect(screen.getByText("Lượt của Lá 2222")).toBeTruthy();
    screenNow.rerender(createElement(MatchScreen, props(view({ turn: 4, turnSeat: 1 }))));
    expect(screen.getByText("Lá 2222 trúng cặp, lật tiếp")).toBeTruthy();
  });

  it("stops the clock during the look at a wrong pair", () => {
    show(view({ phase: "show", deadlineAt: inSeconds(2) }));
    expect(screen.getByRole("timer", { name: "Đồng hồ tạm dừng" })).toBeTruthy();
    expect(screen.getByText("Bạn chưa khớp. Nhớ chỗ nhé!")).toBeTruthy();
  });

  it("waits for the result once every pair is taken", () => {
    show(view({ cards: down().map((c) => taken(c.position, `w${c.position}`, 0)) }));
    expect(screen.getByText("Hết bàn! Đang tính kết quả…")).toBeTruthy();
  });

  it("words a late or stale flip its own way, and lets it be tried again", async () => {
    move.mockResolvedValueOnce({ ok: false, code: "TOO_LATE" }).mockResolvedValueOnce({ ok: false, code: "WRONG_ROUND" });
    show(view());
    await tap(card(1));
    expect(screen.getByRole("alert").textContent).toBe("Hết giờ, thẻ đó không được tính.");
    await tap(card(1));
    expect(screen.getByRole("alert").textContent).toBe("Đã sang lượt khác rồi.");
    expect(move).toHaveBeenCalledTimes(2);
  });

  it("asks before leaving and holds the frame's dialog", async () => {
    const { container } = show(view(), { dialog: createElement("p", null, "hỏi rời trận") });
    expect(container.querySelector(".gc")?.textContent).toContain("hỏi rời trận");
    await tap(screen.getByRole("button", { name: "Rời trận" }));
    expect(onAskLeave).toHaveBeenCalled();
  });

  it("says the opponent dropped", () => {
    show(view({}, [player(0), player(1, { connected: false, graceEndsAt: inSeconds(20) })]));
    expect(screen.getByText(/chưa ai lật thẻ nào/)).toBeTruthy();
  });

  it("has no flip motion when motion is reduced", () => {
    const css = readFileSync(`${import.meta.dirname}/memory-duel.css`, "utf8");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain('html[data-motion="off"] .gcm-play');
  });
});

describe("the result", () => {
  const result = (over: Partial<NonNullable<Match["result"]>> = {}): NonNullable<Match["result"]> => ({
    winnerSeat: 0, endReason: "finished", xpAwarded: 5, dailyXpToday: 10, dailyCap: 20,
    pairs: [{ word: "lemon", meaningVi: "quả chanh", takenBy: 0 }, { word: "milk", meaningVi: "sữa", takenBy: 1 }, { word: "egg", meaningVi: "trứng", takenBy: null }],
    ...over,
  });
  const finished = (over: Partial<NonNullable<Match["result"]>> = {}, status: Match["status"] = "completed") =>
    show(view({ status, result: result(over) }, [player(0, { score: 5 }), player(1, { score: 3 })]));

  it("says who won, the XP and who took each word", () => {
    finished();
    expect(screen.getByText("Bạn thắng!")).toBeTruthy();
    expect(screen.getByText("+5 XP")).toBeTruthy();
    const rows = screen.getByRole("list", { name: "Các cặp trong trận" }).querySelectorAll("li");
    expect([...rows].map((row) => row.textContent)).toEqual(["lemon quả chanhBạn", "milk sữaLá 2222", "egg trứngChưa ai lấy"]);
    expect(screen.getByRole("button", { name: "Báo cáo hoặc chặn" })).toBeTruthy();
  });

  it("calls a level score a draw", () => {
    finished({ winnerSeat: null });
    expect(screen.getByText("Hoà nhau!")).toBeTruthy();
  });

  it("says a cancelled match has no winner and no XP", () => {
    finished({ winnerSeat: null, endReason: "cancelled", xpAwarded: 0, pairs: [] }, "cancelled");
    expect(screen.getByText("Trận đã huỷ")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Các cặp trong trận" })).toBeNull();
  });
});

describe("the package", () => {
  it("makes a Lật thẻ room with or without a topic", () => {
    expect(memoryDuelUi.createInput(null, null)).toEqual({ game: "memory" });
    expect(memoryDuelUi.createInput("food", null)).toEqual({ game: "memory", topic: "food" });
    expect(memoryDuelUi.Options).toBeNull();
    expect(memoryDuelUi.settingsSummary(view(), "Đồ ăn")).toBe("Đồ ăn · 8 cặp · 15 giây mỗi lượt");
  });

  it("offers only topics with enough words for a board", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: true, status: 200, json: async () => ({ topics: [{ key: "food", count: 8 }, { key: "work", count: 7 }] }) }));
    expect(await memoryDuelUi.loadTopics()).toEqual(["food"]);
    vi.unstubAllGlobals();
  });
});
