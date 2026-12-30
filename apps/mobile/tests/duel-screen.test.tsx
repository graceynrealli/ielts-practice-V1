import { initialOf } from "../components/games/duel/parts";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Alert, AppState, BackHandler, Share } from "react-native";
import { ApiError, type DuelView } from "@ielts/shared";

import GhepChuRoute from "../app/games/ghep-chu";
import DuelRoute from "../app/games/ghep-chu-duel";

const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: () => true };
const mockScreenOptions = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => mockRouter, Stack: { Screen: ({ options }: { options: object }) => { mockScreenOptions(options); return null; } } }));
// This file is about Ghép chữ alone, whatever packages the other games have.
jest.mock("../components/games/memory-duel", () => ({ memoryDuelUi: null }));
jest.mock("../components/games/wordsearch-duel", () => ({ wordSearchDuelUi: null }));
jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));

const mockDuelApi = { enabled: jest.fn(), ticket: jest.fn(), createRoom: jest.fn(), joinRoom: jest.fn(), report: jest.fn() };
jest.mock("../lib/duel-api", () => ({ duelApi: new Proxy({}, { get: (_t, name: string) => (...args: unknown[]) => (mockDuelApi as Record<string, jest.Mock>)[name]!(...args) }) }));

const mockProgress = jest.fn();
jest.mock("../lib/api", () => ({ API_URL: "http://api.test", api: { getGhepChuProgress: (tz: number) => mockProgress(tz), getFirstWin: async () => ({ xp: 0, claimed: false }) } }));

let mockUser: { id: string } | null = { id: "u1" };
jest.mock("../lib/session", () => ({
  useSession: () => ({ ready: true, user: mockUser, error: null, busy: false, googleConfigured: false, mockEnabled: false, saveStatus: "idle", pending: 0, savedCount: 0, refreshXp: () => undefined }),
}));

type FakeSocket = { url: string; options: { auth: unknown }; fire: (event: string, payload?: unknown) => void; sent: [string, unknown][]; closed: boolean; reply: unknown };
const mockSockets: FakeSocket[] = [];
type MockListener = (value: unknown) => void;
jest.mock("socket.io-client", () => ({
  io: (url: string, options: { auth: unknown }) => {
    const listeners = new Map<string, MockListener>();
    const socket = {
      url, options, sent: [] as [string, unknown][], closed: false, reply: { ok: true } as unknown,
      on: (event: string, listener: MockListener) => listeners.set(event, listener),
      fire: (event: string, value?: unknown) => listeners.get(event)?.(value),
      timeout: () => ({ emitWithAck: async (event: string, body: object) => { socket.sent.push([event, body]); return socket.reply; } }),
      disconnect: () => { socket.closed = true; },
    };
    mockSockets.push(socket);
    return socket;
  },
}));

const player = (seat: 0 | 1, over: object = {}) => ({ seat, nickname: seat ? "Lá 1234" : "Mầm 4821", owner: seat === 0, ready: false, connected: true, graceEndsAt: null, score: 0, submitted: false, hintsLeft: 2, ...over });
let version = 0;
const view = (over: Partial<DuelView> = {}): DuelView => ({
  game: "ghepchu", version: ++version, serverNow: new Date().toISOString(), you: 0, roomId: "r1", code: "K7M2QX", roomStatus: "waiting",
  settings: { topic: "food", size: 10 }, players: [player(0)], match: null, ...over,
});
const match = (status: "countdown" | "in_progress", deadlineAt: string): DuelView["match"] => ({
  matchId: "m1", status, roundIndex: 0, total: 10, phase: "open", deadlineAt, puzzle: null, yourResult: null, openedHints: [], reveal: null, result: null,
});

const socket = () => mockSockets[mockSockets.length - 1]!;
const wait = () => act(async () => { await Promise.resolve(); });
const press = async (label: string) => { await fireEvent.press(screen.getByLabelText(label)); await wait(); };
const push = async (state: DuelView) => { await act(async () => socket().fire("duel:state", state)); };
const open = async () => { await render(<DuelRoute />); await wait(); };
const enterRoom = async (state: Partial<DuelView> = {}) => { await open(); await press("Tạo phòng"); await push(view(state)); };

beforeEach(async () => {
  await AsyncStorage.clear();
  mockUser = { id: "u1" };
  mockSockets.length = 0;
  for (const mock of Object.values(mockDuelApi)) mock.mockReset();
  mockDuelApi.enabled.mockResolvedValue({ ghepchu: true, memory: false, wordsearch: false });
  mockDuelApi.ticket.mockResolvedValue("t1");
  mockDuelApi.createRoom.mockResolvedValue({ roomId: "r1", code: "K7M2QX", game: "ghepchu" });
  mockDuelApi.joinRoom.mockResolvedValue({ roomId: "r1", code: "K7M2QX", game: "ghepchu" });
  mockProgress.mockReset().mockResolvedValue({ hints: 5, hintCap: 10, giftAvailable: false, topics: [{ key: "food", total: 12, learned: 0, stars: 0 }] });
});

describe("duel lobby", () => {
  it("asks a signed-out player to sign in", async () => {
    mockUser = null;
    await open();
    expect(screen.getByText("Đăng nhập để đấu với bạn.")).toBeTruthy();
    expect(mockDuelApi.enabled).not.toHaveBeenCalled();
  });

  it("says so when the duel is switched off", async () => {
    mockDuelApi.enabled.mockResolvedValue({ ghepchu: false, memory: false, wordsearch: false });
    await open();
    expect(screen.getByText("Đấu online đang tạm tắt.")).toBeTruthy();
  });

  it("creates a room with the chosen topic and size and connects to it", async () => {
    await open();
    await press("Đồ ăn");
    await press("15 từ");
    await press("Tạo phòng");
    expect(mockDuelApi.createRoom).toHaveBeenCalledWith({ size: 15, topic: "food" });
    expect(socket().url).toBe("http://api.test/duel");
    expect(socket().options).toEqual({ auth: { ticket: "t1", roomId: "r1", games: ["ghepchu"] }, transports: ["websocket"], reconnection: false });
  });

  it("joins with a typed code, and explains a refusal", async () => {
    mockDuelApi.joinRoom.mockRejectedValueOnce(new ApiError(409, "x", "ROOM_FULL"));
    await open();
    await fireEvent.changeText(screen.getByLabelText("Mã phòng"), "k7m 2qx");
    await press("Vào");
    expect(mockDuelApi.joinRoom).toHaveBeenCalledWith("K7M2QX", ["ghepchu"]);
    expect(screen.getByText("Phòng đã đủ 2 người.")).toBeTruthy();
    await press("Vào");
    expect(socket().url).toBe("http://api.test/duel");
  });

  it("does not ask the server about a code that cannot exist", async () => {
    await open();
    await fireEvent.changeText(screen.getByLabelText("Mã phòng"), "abc");
    await press("Vào");
    expect(mockDuelApi.joinRoom).not.toHaveBeenCalled();
    expect(screen.getByText(/Mã phòng gồm 6 ký tự/)).toBeTruthy();
  });
});

describe("duel waiting room", () => {
  it("shows the code, shares it, and waits for the other player", async () => {
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction", activityType: undefined });
    await enterRoom();
    expect(screen.getByText("K7M2QX")).toBeTruthy();
    expect(screen.getByText("Đồ ăn · 10 từ · 30 giây mỗi từ")).toBeTruthy();
    expect(screen.getByLabelText("Chờ người chơi thứ hai").props.accessibilityState.disabled).toBe(true);
    await press("Chia sẻ link mời");
    expect(share).toHaveBeenCalledWith({ message: expect.stringContaining("K7M2QX") });
  });

  it("lets the owner start once the guest is ready", async () => {
    await enterRoom({ players: [player(0), player(1)] });
    expect(screen.getByLabelText("Chờ Lá 1234 sẵn sàng").props.accessibilityState.disabled).toBe(true);
    await push(view({ roomStatus: "ready", players: [player(0), player(1, { ready: true })] }));
    await press("Bắt đầu");
    expect(socket().sent).toEqual([["duel:start", {}]]);
  });

  it("lets the guest say ready and shows a refusal", async () => {
    await enterRoom({ you: 1, players: [player(0), player(1)] });
    await press("Sẵn sàng");
    expect(socket().sent).toEqual([["duel:ready", { ready: true }]]);
    socket().reply = { ok: false, code: "RATE_LIMITED" };
    await push(view({ you: 1, players: [player(0), player(1, { ready: true })] }));
    await press("Bỏ sẵn sàng");
    expect(screen.getByText(/Bạn bấm nhanh quá/)).toBeTruthy();
  });

  it("leaves the room and goes back to the lobby", async () => {
    await enterRoom();
    await press("Rời phòng");
    expect(socket().sent).toEqual([["duel:leave", {}]]);
    expect(socket().closed).toBe(true);
    expect(screen.getByLabelText("Tạo phòng")).toBeTruthy();
  });

  it("shows offline, reconnects with a new ticket when the app comes back", async () => {
    const listeners: ((state: string) => void)[] = [];
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => { listeners.push(listener as (state: string) => void); return { remove: jest.fn() }; });
    await enterRoom();
    await act(async () => socket().fire("disconnect"));
    expect(screen.getByText("Mất kết nối. Đang thử lại...")).toBeTruthy();
    mockDuelApi.ticket.mockResolvedValue("t2");
    await act(async () => { listeners.forEach((listener) => listener("active")); });
    await wait();
    expect(socket().options.auth).toEqual({ ticket: "t2", roomId: "r1", games: ["ghepchu"] });
  });

  it.each([
    ["duel:replaced", undefined, "Phòng này vừa được mở trên thiết bị khác."],
    ["connect_error", new Error("NOT_IN_ROOM"), "Bạn không còn ở trong phòng này. Thường là do mất mạng quá lâu."],
  ])("ends on %s", async (event, payload, text) => {
    await enterRoom();
    await act(async () => socket().fire(event, payload));
    expect(screen.getByText(text)).toBeTruthy();
    await press("Về trang đấu");
    expect(screen.getByLabelText("Tạo phòng")).toBeTruthy();
  });

  it("says when the room has expired", async () => {
    await enterRoom();
    await push(view({ roomStatus: "expired" }));
    expect(screen.getByText("Phòng đã hết hạn.")).toBeTruthy();
  });

  it("stops the session when the screen closes", async () => {
    await enterRoom();
    await screen.unmount();
    expect(socket().closed).toBe(true);
  });

  it("counts down by the server's clock, then hands over to the match", async () => {
    await enterRoom({ players: [player(0), player(1)] });
    // The server is a minute ahead of this phone.
    const server = Date.now() + 60_000;
    await push(view({ serverNow: new Date(server).toISOString(), roomStatus: "in_match", players: [player(0), player(1)], match: match("countdown", new Date(server + 3_000).toISOString()) }));
    expect(screen.getByText("3")).toBeTruthy();
    await push(view({ roomStatus: "in_match", players: [player(0), player(1)], match: { ...match("in_progress", new Date(server + 33_000).toISOString())!, puzzle: { length: 3, meaningVi: "con mèo", pos: "n", topic: "animals", slots: ["c", null, null], tiles: ["a", "t"], maxHints: 1 } } }));
    expect(screen.getByLabelText("Thoát trận")).toBeTruthy();
  });
});

describe("duel when things go wrong", () => {
  afterEach(() => jest.useRealTimers());

  it("retries by itself and on demand when the API cannot be reached", async () => {
    jest.useFakeTimers();
    mockDuelApi.enabled.mockRejectedValue(new TypeError("offline"));
    await open();
    expect(screen.getByText(/Kiểm tra mạng/)).toBeTruthy();
    expect(screen.queryByText("Đấu online đang tạm tắt.")).toBeNull();
    await press("Thử lại");
    expect(mockDuelApi.enabled).toHaveBeenCalledTimes(2);
    mockDuelApi.enabled.mockResolvedValue({ ghepchu: true, memory: false, wordsearch: false });
    await act(async () => { await jest.advanceTimersByTimeAsync(30_000); });
    expect(screen.getByLabelText("Tạo phòng")).toBeTruthy();
  });

  it("takes a 404 as switched off, with nothing to retry", async () => {
    mockDuelApi.enabled.mockRejectedValue(new ApiError(404, "x"));
    await open();
    expect(screen.getByText("Đấu online đang tạm tắt.")).toBeTruthy();
    expect(screen.queryByLabelText("Thử lại")).toBeNull();
  });

  it("leads back to the room of an unfinished match", async () => {
    await enterRoom({ players: [player(0), player(1)] });
    // The app is closed mid-match and opened again.
    await screen.unmount();
    mockDuelApi.createRoom.mockRejectedValue(new ApiError(409, "x", "ALREADY_IN_ROOM"));
    await open();
    await press("Tạo phòng");
    expect(screen.getByText(/Bạn đang ở trong một trận chưa xong/)).toBeTruthy();
    await press("Quay lại phòng K7M2QX");
    expect(socket().options.auth).toEqual({ ticket: "t1", roomId: "r1", games: ["ghepchu"] });
  });

  it("forgets the room once it has been left", async () => {
    await enterRoom();
    await press("Rời phòng");
    expect(screen.queryByLabelText("Quay lại phòng K7M2QX")).toBeNull();
  });

  it("does not offer another account's room", async () => {
    await enterRoom();
    await screen.unmount();
    mockUser = { id: "u2" };
    await open();
    expect(screen.queryByLabelText("Quay lại phòng K7M2QX")).toBeNull();
  });

  it.each([
    "https://ielts.example/games/ghepchu/duel?code=K7M2QX",
    "Đấu Ghép chữ với mình nhé! Mã phòng: K7M2QX",
  ])("takes the code out of a pasted invite (%s)", async (pasted) => {
    await open();
    await fireEvent.changeText(screen.getByLabelText("Mã phòng"), pasted);
    expect(screen.getByLabelText("Mã phòng").props.value).toBe("K7M2QX");
  });

  it("offers to play here after another device took over", async () => {
    await enterRoom();
    await act(async () => socket().fire("duel:replaced"));
    const before = mockSockets.length;
    await press("Chơi ở đây");
    expect(mockSockets.length).toBe(before + 1);
    await push(view());
    expect(screen.getByText("K7M2QX")).toBeTruthy();
  });

  it("says so when the duel is switched off under a room", async () => {
    mockDuelApi.ticket.mockRejectedValue(new ApiError(404, "x"));
    await open();
    await press("Tạo phòng");
    expect(screen.getByText("Đấu online đang tạm tắt.")).toBeTruthy();
  });

  it("does not leave the countdown frozen while reconnecting", async () => {
    await enterRoom({ players: [player(0), player(1)] });
    await push(view({ roomStatus: "in_match", players: [player(0), player(1)], match: match("countdown", new Date(Date.now() + 3_000).toISOString()) }));
    await act(async () => socket().fire("disconnect"));
    expect(screen.getByText("Đang kết nối lại...")).toBeTruthy();
    expect(screen.queryByText("3")).toBeNull();
  });
});

const puzzle = { length: 3, meaningVi: "con mèo", pos: "n", topic: "animals", slots: ["c", null, null], tiles: ["a", "t", "q", "z"], maxHints: 1 };
const nextPuzzle = { ...puzzle, meaningVi: "con chó", slots: ["d", null, null], tiles: ["o", "g", "x", "y"] };
const MATCH_ID = "0b0e1f6a-0000-4000-8000-000000000001";
type MatchView = NonNullable<DuelView["match"]>;
const inSeconds = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();
const duel = (over: Partial<MatchView> = {}, players: DuelView["players"] = [player(0), player(1)], state: Partial<DuelView> = {}) =>
  view({
    roomStatus: "in_match",
    players,
    match: { matchId: MATCH_ID, status: "in_progress", roundIndex: 0, total: 10, phase: "open", deadlineAt: inSeconds(30), puzzle, yourResult: null, openedHints: [], reveal: null, result: null, ...over },
    ...state,
  });
const revealed = (mine: string[] | null, theirs: string[] | null) =>
  duel({
    phase: "reveal", deadlineAt: inSeconds(3), yourResult: mine ? { correct: true, letters: mine } : null,
    reveal: { word: "cat", answers: [{ seat: 0, letters: mine, correct: mine?.join("") === "at", ms: mine ? 4200 : null }, { seat: 1, letters: theirs, correct: theirs?.join("") === "at", ms: theirs ? 9000 : null }] },
  }, [player(0, { score: mine ? 1 : 0, submitted: mine !== null }), player(1, { submitted: theirs !== null })]);
type Result = NonNullable<MatchView["result"]>;
const finished = (result: Partial<Result> = {}, players: DuelView["players"] = [player(0, { score: 2 }), player(1, { score: 1 })]) =>
  duel({
    status: result.endReason === "cancelled" ? "cancelled" : "completed", puzzle: null,
    result: { winnerSeat: 0, endReason: "finished", words: [{ word: "cat", meaningVi: "con mèo", correct: [true, false] }], xpAwarded: 2, dailyXpToday: 5, dailyCap: 20, ...result },
  }, players, { roomStatus: "waiting" });
const gone = player(1, { connected: false, score: 0 });
const disabled = (label: string) => screen.getByLabelText(label).props.accessibilityState.disabled;
const spell = async (letters: string) => { for (const letter of letters) await press(`Chọn chữ ${letter}`); };
const lastSent = () => socket().sent[socket().sent.length - 1];
const playing = async (state: DuelView = duel()) => { await open(); await press("Tạo phòng"); await push(state); };

describe("duel match", () => {
  let back: (() => boolean | null | undefined)[] = [];
  let appListeners: ((state: string) => void)[] = [];
  beforeEach(() => {
    back = [];
    appListeners = [];
    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_type, listener) => {
      back.push(listener as () => boolean | null | undefined);
      return { remove: () => { back = back.filter((one) => one !== (listener as unknown)); } };
    });
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => { appListeners.push(listener as (state: string) => void); return { remove: jest.fn() }; });
  });
  afterEach(() => jest.restoreAllMocks());
  const hardwareBack = () => act(async () => { expect(back[back.length - 1]!()).toBe(true); });

  it("plays a whole match: countdown, words, reveal, result and rematch", async () => {
    const speech = jest.requireMock("expo-speech") as { speak: jest.Mock };
    speech.speak.mockClear();
    await enterRoom({ players: [player(0), player(1, { ready: true })] });
    await press("Bắt đầu");
    await push(duel({ status: "countdown", puzzle: null, deadlineAt: inSeconds(3) }));
    expect(screen.getByText("Chuẩn bị nhé!")).toBeTruthy();

    await push(duel());
    expect(screen.getByText("con mèo")).toBeTruthy();
    expect(screen.getByText("Từ 1/10")).toBeTruthy();
    expect(screen.getByText("Lá 1234 đang ghép...")).toBeTruthy();
    expect(disabled("Nộp")).toBe(true);
    expect(screen.queryByLabelText("Nghe lại")).toBeNull();
    await spell("at");
    await press("Nộp");
    expect(lastSent()).toEqual(["duel:submit", { actionId: expect.stringMatching(/^[0-9a-f-]{36}$/), matchId: MATCH_ID, roundIndex: 0, letters: ["a", "t"] }]);
    await push(duel({ yourResult: { correct: true, letters: ["a", "t"] } }, [player(0, { submitted: true }), player(1)]));
    expect(screen.getByText("Đúng rồi!")).toBeTruthy();
    expect(screen.getByText("Chờ Lá 1234 ghép xong...")).toBeTruthy();
    expect(screen.queryByLabelText("Nộp")).toBeNull();
    expect(speech.speak).not.toHaveBeenCalled();

    await push(revealed(["a", "t"], null));
    expect(screen.getByText("cat")).toBeTruthy();
    expect(screen.getByLabelText("Bạn: cat, đúng, 4,2 giây")).toBeTruthy();
    expect(screen.getByLabelText("Lá 1234: không nộp")).toBeTruthy();
    expect(screen.getByText(/Từ tiếp theo sau \d giây/)).toBeTruthy();
    expect(speech.speak).toHaveBeenCalledWith("cat", expect.anything());

    await push(duel({ roundIndex: 1, puzzle: nextPuzzle }, [player(0, { score: 1 }), player(1, { submitted: true })]));
    expect(screen.getByText("con chó")).toBeTruthy();
    expect(screen.getByLabelText("Tỉ số: bạn 1, Lá 1234 0")).toBeTruthy();
    expect(screen.getByText("Lá 1234 đã nộp")).toBeTruthy();
    expect(screen.getByLabelText("Ô trống 2")).toBeTruthy();

    await push(finished());
    expect(screen.getByText("Bạn thắng!")).toBeTruthy();
    expect(screen.getByText("2 : 1")).toBeTruthy();
    expect(screen.getByText("+2 XP")).toBeTruthy();
    expect(screen.getByLabelText("cat: con mèo. Bạn đúng, Lá 1234 sai")).toBeTruthy();
    await press("Đấu lại");
    expect(lastSent()).toEqual(["duel:rematch", {}]);
    expect(disabled("Chờ Lá 1234 đồng ý")).toBe(true);

    await push(duel({ matchId: "0b0e1f6a-0000-4000-8000-000000000002", status: "countdown", puzzle: null, deadlineAt: inSeconds(3) }));
    expect(screen.getByText("Chuẩn bị nhé!")).toBeTruthy();
  });

  it("takes a letter back, and uses a hint the server sends", async () => {
    await playing();
    await press("Chọn chữ q");
    await press("Ô 2: q");
    expect(screen.getByLabelText("Ô trống 2")).toBeTruthy();
    await press("Mở 1 chữ");
    expect(lastSent()).toEqual(["duel:hint", expect.objectContaining({ roundIndex: 0, filled: [null, null] })]);
    await push(duel({ openedHints: [{ position: 1, letter: "a" }] }, [player(0, { hintsLeft: 1 }), player(1)]));
    expect(screen.getByLabelText("Ô 2: a").props.accessibilityState.disabled).toBe(true);
    expect(disabled("Mở 1 chữ")).toBe(true);
    await push(duel({ roundIndex: 1, puzzle: nextPuzzle }, [player(0, { hintsLeft: 0 }), player(1)]));
    expect(disabled("Hết gợi ý")).toBe(true);
  });

  it("says that a hint with nothing safe to open was still used up", async () => {
    await playing();
    socket().reply = { ok: false, code: "WORD_LIMIT" };
    await press("Mở 1 chữ");
    await push(duel({}, [player(0, { hintsLeft: 1 }), player(1)]));
    expect(screen.getByText(/nhiều nhất 1 ô chưa đúng.*đã mất 1 gợi ý/)).toBeTruthy();
    expect(screen.getByText("Còn 1 gợi ý")).toBeTruthy();
  });

  it("says when a word has no more hints to give, which costs nothing", async () => {
    await playing();
    let answer: (reply: object) => void = () => undefined;
    socket().reply = new Promise((resolve) => { answer = resolve; });
    // The word's last hint was opened by an earlier press whose state is only arriving now.
    await press("Mở 1 chữ");
    await push(duel({ openedHints: [{ position: 1, letter: "a" }] }, [player(0, { hintsLeft: 1 }), player(1)]));
    await act(async () => answer({ ok: false, code: "WORD_LIMIT" }));
    expect(screen.queryByText(/đã mất 1 gợi ý/)).toBeNull();
    expect(screen.getByText(/không mở thêm được/)).toBeTruthy();
  });

  it("says why a word was refused", async () => {
    await playing();
    await spell("at");
    socket().reply = { ok: false, code: "TOO_LATE" };
    await press("Nộp");
    expect(screen.getByText(/Hết giờ rồi/)).toBeTruthy();
  });

  it("keeps the letters while offline, and gets the state again after the app was in the background", async () => {
    await playing();
    await press("Chọn chữ a");
    await act(async () => socket().fire("disconnect"));
    expect(screen.getByText("Mất kết nối. Đang thử lại...")).toBeTruthy();
    expect(screen.getByText(/Trận vẫn chạy/)).toBeTruthy();
    await press("Chọn chữ t");
    expect(disabled("Nộp")).toBe(true);
    const before = mockSockets.length;
    await act(async () => { appListeners.forEach((listener) => listener("active")); });
    await wait();
    expect(mockSockets.length).toBe(before + 1);
    await push(duel());
    expect(screen.queryByText("Mất kết nối. Đang thử lại...")).toBeNull();
    expect(screen.getByLabelText("Ô 2: a")).toBeTruthy();
    await push(duel({ yourResult: { correct: false, letters: ["q", "z"] } }, [player(0, { submitted: true }), player(1)]));
    expect(screen.getByText("Chưa đúng")).toBeTruthy();
    expect(screen.getByLabelText("Ô 2: q")).toBeTruthy();
  });

  it("counts down the seat of an opponent who lost the connection", async () => {
    await playing();
    await push(duel({}, [player(0), player(1, { connected: false, graceEndsAt: inSeconds(25) })]));
    expect(screen.getByText(/Lá 1234 mất mạng. Giữ chỗ thêm 2\d giây/)).toBeTruthy();
    expect(screen.getByLabelText("Chọn chữ a")).toBeTruthy();
  });

  it("locks the word once time is up", async () => {
    await playing();
    await spell("at");
    await push(duel({ deadlineAt: inSeconds(0) }));
    expect(screen.getByText("Hết giờ!")).toBeTruthy();
    expect(disabled("Nộp")).toBe(true);
    expect(disabled("Mở 1 chữ")).toBe(true);
  });

  it("drops the send error once the server shows the answer arrived", async () => {
    await playing();
    await spell("at");
    socket().reply = Promise.reject(new Error("ack timeout"));
    await press("Nộp");
    expect(screen.getByText(/chưa gửi được/)).toBeTruthy();
    await push(duel({ yourResult: { correct: true, letters: ["a", "t"] } }));
    expect(screen.queryByText(/chưa gửi được/)).toBeNull();
  });

  it("asks before leaving, from the button and from the hardware back key", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await playing();
    expect(mockScreenOptions).toHaveBeenLastCalledWith({ gestureEnabled: false });
    await press("Thoát trận");
    await hardwareBack();
    expect(alert).toHaveBeenCalledTimes(2);
    expect(alert).toHaveBeenLastCalledWith("Thoát trận?", "Thoát bây giờ là bạn thua ngay và không được XP. Nếu chưa ai nộp từ nào thì trận bị hủy, không ai thua.", expect.any(Array));
    expect(socket().sent).toEqual([]);
    await act(async () => { alert.mock.calls[1]![2]![1]!.onPress!(); });
    expect(lastSent()).toEqual(["duel:leave", {}]);
    expect(screen.getByLabelText("Tạo phòng")).toBeTruthy();
    expect(mockScreenOptions).toHaveBeenLastCalledWith({ gestureEnabled: true });
  });

  it("leaves a finished match without asking", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await playing(finished());
    await hardwareBack();
    await wait();
    expect(alert).not.toHaveBeenCalled();
    expect(lastSent()).toEqual(["duel:leave", {}]);
    expect(screen.getByLabelText("Tạo phòng")).toBeTruthy();
  });

  it.each<[string, Partial<Result>, DuelView["players"], string, RegExp]>([
    ["lost", { winnerSeat: 1 }, [player(0, { score: 1 }), player(1, { score: 2 })], "Bạn thua rồi", /Lá 1234 đúng nhiều hơn/],
    ["won on time", {}, [player(0, { score: 1 }), player(1, { score: 1 })], "Bạn thắng!", /Bằng điểm, bạn nhanh hơn/],
    ["draw", { winnerSeat: null }, [player(0), player(1)], "Hòa nhau", /Bằng điểm và bằng thời gian/],
    ["opponent left", { endReason: "left" }, [player(0, { score: 1 }), gone], "Bạn thắng!", /Lá 1234 đã thoát trận/],
    ["opponent timed out", { endReason: "disconnect_timeout" }, [player(0), gone], "Bạn thắng!", /Lá 1234 mất mạng quá lâu/],
    ["cancelled", { endReason: "cancelled", winnerSeat: null, words: [], xpAwarded: 0 }, [player(0), gone], "Trận bị hủy", /Không ai thắng, không có XP/],
  ])("explains a result: %s", async (_name, result, players, title, reason) => {
    await playing(finished(result, players));
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.getByText(reason)).toBeTruthy();
  });

  it("says when XP is capped, and when it is not counted yet", async () => {
    await playing(finished({ xpAwarded: 0, dailyXpToday: 20 }));
    expect(screen.getByText(/trần XP/)).toBeTruthy();
    await push(finished({ xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 }));
    expect(screen.getByText("Đang tính XP...")).toBeTruthy();
  });

  it("offers the code instead of a rematch once the opponent is gone, and shows the waiting room when someone joins", async () => {
    await playing(finished({ endReason: "cancelled", winnerSeat: null, words: [] }, [player(0), gone]));
    expect(screen.queryByLabelText("Đấu lại")).toBeNull();
    expect(screen.getByText(/Lá 1234 đã rời phòng/)).toBeTruthy();
    expect(screen.getByText(/K7M2QX/)).toBeTruthy();
    expect(screen.getByLabelText("Chia sẻ link mời")).toBeTruthy();
    await push(view({ players: [player(0), player(1)] }));
    expect(screen.getByText("Phòng chờ")).toBeTruthy();
  });

  it("says when the opponent asks for a rematch, and still takes our answer", async () => {
    await playing(finished());
    expect(screen.queryByText(/muốn đấu lại/)).toBeNull();
    await push(finished({}, [player(0), player(1, { ready: true })]));
    expect(screen.getByText("Lá 1234 muốn đấu lại!")).toBeTruthy();
    await press("Đấu lại");
    expect(lastSent()).toEqual(["duel:rematch", {}]);
  });

  it("draws an avatar as the first letter of the nickname", () => {
    expect(initialOf("Mầm 4821")).toBe("M");
    expect(initialOf("lá 1234")).toBe("L");
  });

  it("holds the rematch while the opponent is reconnecting, and explains a refusal", async () => {
    await playing(finished({}, [player(0), player(1, { connected: false, graceEndsAt: inSeconds(20) })]));
    expect(disabled("Chờ Lá 1234 kết nối lại")).toBe(true);
    await push(finished());
    socket().reply = { ok: false, code: "NOT_READY" };
    await press("Đấu lại");
    expect(screen.getByText(/Chưa đấu lại được/)).toBeTruthy();
    expect(screen.getByLabelText("Đấu lại")).toBeTruthy();
  });

  it("reports and blocks the opponent, after which there is no rematch", async () => {
    mockDuelApi.report.mockRejectedValueOnce(new TypeError("offline")).mockResolvedValue(undefined);
    await playing(finished());
    await press("Báo cáo hoặc chặn");
    await press("Tên không phù hợp");
    await press("Chặn người này");
    expect(screen.getByText(/Chưa gửi được/)).toBeTruthy();
    await press("Chặn người này");
    expect(mockDuelApi.report).toHaveBeenLastCalledWith({ matchId: MATCH_ID, block: true, reason: "nickname" });
    expect(screen.getByText(/Đã chặn Lá 1234/)).toBeTruthy();
    expect(screen.queryByLabelText("Đấu lại")).toBeNull();
    expect(screen.queryByLabelText("Báo cáo hoặc chặn")).toBeNull();
  });

  it("can report without blocking", async () => {
    mockDuelApi.report.mockResolvedValue(undefined);
    await playing(finished());
    await press("Báo cáo hoặc chặn");
    await press("Chỉ báo cáo");
    expect(mockDuelApi.report).toHaveBeenCalledWith({ matchId: MATCH_ID, block: false });
    expect(screen.getByLabelText("Đấu lại")).toBeTruthy();
  });
});

describe("entry from the Ghép chữ map", () => {
  const openMap = async () => { await render(<GhepChuRoute />); await wait(); };

  it("opens the duel when it is switched on", async () => {
    await openMap();
    await press("⚔️ Rủ bạn so tài");
    expect(mockRouter.push).toHaveBeenCalledWith("/games/ghep-chu-duel");
  });

  it("appears once the API can be reached again", async () => {
    jest.useFakeTimers();
    mockDuelApi.enabled.mockRejectedValueOnce(new TypeError("offline"));
    await openMap();
    expect(screen.queryByLabelText("⚔️ Rủ bạn so tài")).toBeNull();
    await act(async () => { await jest.advanceTimersByTimeAsync(30_000); });
    expect(screen.getByLabelText("⚔️ Rủ bạn so tài")).toBeTruthy();
    jest.useRealTimers();
  });

  it.each([[false], [new TypeError("offline")]])("stays hidden otherwise (%p)", async (answer) => {
    if (answer === false) mockDuelApi.enabled.mockResolvedValue({ ghepchu: false, memory: false, wordsearch: false });
    else mockDuelApi.enabled.mockRejectedValue(answer);
    await openMap();
    expect(screen.getByLabelText("▶ Oánh solo")).toBeTruthy();
    expect(screen.queryByLabelText("⚔️ Rủ bạn so tài")).toBeNull();
  });
});
