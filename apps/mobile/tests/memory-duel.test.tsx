import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { MEMORY_STYLES, type DuelSession, type MemoryCardView, type MemoryDuelView } from "@ielts/shared";

import { memoryDuelUi } from "../components/games/memory-duel";
import type { DuelMatchProps } from "../components/games/duel/types";

const mockTopics = jest.fn();
jest.mock("../lib/api", () => ({ API_URL: "http://api.test", api: { getGameTopics: () => mockTopics() } }));
const mockReport = jest.fn();
jest.mock("../lib/duel-api", () => ({ duelApi: { report: (...args: unknown[]) => mockReport(...args) } }));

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

const move = jest.fn();
const onLeave = jest.fn();
const session = { move } as unknown as DuelSession<MemoryDuelView>;
const Match_ = memoryDuelUi!.Match;
const element = (state: MemoryDuelView, over: Partial<DuelMatchProps> = {}) => (
  <Match_ view={state} session={session as unknown as DuelSession} clockOffset={0} offline={false} onLeave={onLeave} {...over} />
);
const show = (state: MemoryDuelView, over: Partial<DuelMatchProps> = {}) => render(element(state, over));
const card = (n: number) => screen.getByLabelText(new RegExp(`^Thẻ ${n}(,|:)`));
const tap = async (label: number) => { await fireEvent.press(card(label)); await act(async () => { await Promise.resolve(); }); };

let announce: jest.SpyInstance;
beforeEach(() => {
  move.mockReset().mockResolvedValue({ ok: true });
  onLeave.mockReset();
  announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => undefined);
});

describe("the board of a running match", () => {
  it("shows and reads out whose turn it is, the time left and both pair counts", async () => {
    await show(view({}, [player(0, { score: 2 }), player(1, { score: 1 })]));
    expect(screen.getByText("Lượt của bạn")).toBeTruthy();
    expect(screen.getByLabelText("Còn 12 giây")).toBeTruthy();
    expect(screen.getByLabelText("Số cặp: bạn 2, Lá 2222 1")).toBeTruthy();
    expect(screen.getByText("Còn 8 cặp")).toBeTruthy();
    expect(announce).toHaveBeenCalledWith("Lượt của bạn");
  });

  it("reads out each card that turns face up, in one announcement with a turn change", async () => {
    const screenNow = await show(view({ turnSeat: 1, cards: cards({ 0: taken(0, "lemon", 0) }) }));
    const next = async (over: Partial<Match>) => {
      announce.mockClear();
      await screenNow.rerender(element(view({ turnSeat: 1, cards: cards({ 0: taken(0, "lemon", 0) }), ...over })));
      return announce.mock.calls.map(([text]) => text);
    };
    expect(await next({ cards: cards({ 0: taken(0, "lemon", 0), 4: up(4, "apple") }) })).toEqual(["Thẻ 5: apple"]);
    // A second call would cut the first one off, so both go in one.
    expect(await next({ phase: "show", cards: cards({ 0: taken(0, "lemon", 0), 4: up(4, "apple"), 5: up(5, "milk") }) })).toEqual([
      "Thẻ 6: milk. Lá 2222 chưa khớp. Nhớ chỗ nhé!",
    ]);
    expect(await next({ turn: 2, turnSeat: 0 })).toEqual(["Lượt của bạn"]);
    expect(await next({ turn: 2, turnSeat: 0, cards: cards({ 0: taken(0, "lemon", 0), 4: up(4, "apple") }) })).toEqual(["Thẻ 5: apple"]);
  });

  it("names the opponent on their turn", async () => {
    await show(view({ turnSeat: 1 }));
    expect(screen.getByText("Lượt của Lá 2222")).toBeTruthy();
    expect(screen.getByText(/Nhìn kỹ thẻ Lá 2222 lật/)).toBeTruthy();
  });

  it.each(MEMORY_STYLES)("draws 16 cards in the %s look, also before they arrive", async (style) => {
    await show(view({ style, cards: [] }));
    expect(screen.getAllByLabelText(/đang úp/)).toHaveLength(16);
  });

  it("says who took a pair in words, not only by colour", async () => {
    await show(view({ cards: cards({ 0: taken(0, "lemon", 0), 1: taken(1, "bread", 1), 2: up(2, "milk") }) }));
    expect(card(1).props.accessibilityLabel).toBe("Thẻ 1: lemon, bạn đã lấy");
    expect(card(2).props.accessibilityLabel).toBe("Thẻ 2: bread, Lá 2222 đã lấy");
    expect(card(3).props.accessibilityLabel).toBe("Thẻ 3: milk");
    // The score row says "Bạn" too.
    expect(screen.getAllByText("Bạn")).toHaveLength(2);
    expect(screen.getByText("Bạn kia")).toBeTruthy();
    expect(screen.getByText("Còn 7 cặp")).toBeTruthy();
  });

  it("flips with a key that carries the turn, and no third card", async () => {
    move.mockReturnValue(new Promise(() => undefined));
    await show(view({ turn: 3 }));
    await tap(5);
    await tap(6);
    await tap(7);
    expect(move.mock.calls).toEqual([
      ["duel:flip", "3:4", { turn: 3, position: 4 }],
      ["duel:flip", "3:5", { turn: 3, position: 5 }],
    ]);
  });

  it("sends nothing on the opponent's turn, offline, time up, the 2 second look or a face-up card", async () => {
    const screenNow = await show(view({ cards: cards({ 0: up(0, "lemon") }) }));
    await tap(1);
    const cases: [MemoryDuelView, boolean][] = [
      [view({ turn: 2, turnSeat: 1 }), false],
      [view({ turn: 3 }), true],
      [view({ turn: 4, deadlineAt: inSeconds(0) }), false],
      [view({ turn: 5, phase: "show" }), false],
    ];
    for (const [state, offline] of cases) {
      await screenNow.rerender(element(state, { offline }));
      await tap(2);
    }
    expect(move).not.toHaveBeenCalled();
  });

  it("says a hit keeps the turn", async () => {
    const screenNow = await show(view({ turn: 1 }));
    await screenNow.rerender(element(view({ turn: 2 })));
    expect(screen.getByText("Trúng cặp! Bạn lật tiếp")).toBeTruthy();
    await screenNow.rerender(element(view({ turn: 3, turnSeat: 1 })));
    expect(screen.getByText("Lượt của Lá 2222")).toBeTruthy();
  });

  it("words a late or stale flip its own way", async () => {
    move.mockResolvedValueOnce({ ok: false, code: "TOO_LATE" }).mockResolvedValueOnce({ ok: false, code: "WRONG_ROUND" });
    await show(view());
    await tap(1);
    expect(screen.getByText("Hết giờ, thẻ đó không được tính.")).toBeTruthy();
    await tap(1);
    expect(screen.getByText("Đã sang lượt khác rồi.")).toBeTruthy();
  });

  it("hands leaving to the frame and says the opponent dropped", async () => {
    await show(view({}, [player(0), player(1, { connected: false, graceEndsAt: inSeconds(20) })]));
    expect(screen.getByText(/chưa ai lật thẻ nào/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Thoát trận"));
    expect(onLeave).toHaveBeenCalled();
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

  it("says who won, the XP and who took each word", async () => {
    await finished();
    expect(screen.getByText("Bạn thắng!")).toBeTruthy();
    expect(screen.getByText("+5 XP")).toBeTruthy();
    expect(screen.getByText("Bạn lấy nhiều cặp hơn.")).toBeTruthy();
    expect(screen.getByLabelText("lemon: quả chanh. Bạn lấy")).toBeTruthy();
    expect(screen.getByLabelText("milk: sữa. Lá 2222 lấy")).toBeTruthy();
    expect(screen.getByLabelText("egg: trứng. Chưa ai lấy")).toBeTruthy();
  });

  it("calls a level score a draw", async () => {
    await finished({ winnerSeat: null });
    expect(screen.getByText("Hòa nhau")).toBeTruthy();
    expect(screen.getByText("Hai người lấy số cặp bằng nhau.")).toBeTruthy();
  });

  it("says a cancelled match has no winner and no XP", async () => {
    await finished({ winnerSeat: null, endReason: "cancelled", xpAwarded: 0, pairs: [] }, "cancelled");
    expect(screen.getByText("Trận bị hủy")).toBeTruthy();
    expect(screen.getByText(/Không ai thắng, không có XP/)).toBeTruthy();
  });

  it("can report and block the opponent", async () => {
    mockReport.mockResolvedValue(undefined);
    await finished();
    await fireEvent.press(screen.getByLabelText("Báo cáo hoặc chặn"));
    await fireEvent.press(screen.getByLabelText("Chặn người này"));
    await act(async () => { await Promise.resolve(); });
    expect(mockReport).toHaveBeenCalledWith({ matchId: "m1", block: true });
    expect(screen.getByText("Đã chặn Lá 2222. Hai bạn sẽ không gặp lại nhau.")).toBeTruthy();
  });
});

describe("the package", () => {
  it("makes a Lật thẻ room and offers only topics with enough words", async () => {
    expect(memoryDuelUi!.createInput(null, null)).toEqual({ game: "memory" });
    expect(memoryDuelUi!.createInput("food", null)).toEqual({ game: "memory", topic: "food" });
    expect(memoryDuelUi!.Options).toBeNull();
    expect(memoryDuelUi!.settingsSummary(view() as never, "Đồ ăn")).toBe("Đồ ăn · 8 cặp · 15 giây mỗi lượt");
    mockTopics.mockResolvedValue([{ key: "food", count: 8 }, { key: "work", count: 7 }]);
    expect(await memoryDuelUi!.loadTopics()).toEqual(["food"]);
  });
});
