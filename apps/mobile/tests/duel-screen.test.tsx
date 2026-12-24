import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AppState, Share } from "react-native";
import { ApiError, type DuelView } from "@ielts/shared";

import GhepChuRoute from "../app/games/ghep-chu";
import DuelRoute from "../app/games/ghep-chu-duel";

const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: () => true };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));

const mockDuelApi = { enabled: jest.fn(), ticket: jest.fn(), createRoom: jest.fn(), joinRoom: jest.fn() };
jest.mock("../lib/duel-api", () => ({ duelApi: new Proxy({}, { get: (_t, name: string) => (...args: unknown[]) => (mockDuelApi as Record<string, jest.Mock>)[name]!(...args) }) }));

const mockProgress = jest.fn();
jest.mock("../lib/api", () => ({ API_URL: "http://api.test", api: { getGhepChuProgress: (tz: number) => mockProgress(tz) } }));

let mockUser: { id: string } | null = { id: "u1" };
jest.mock("../lib/session", () => ({
  useSession: () => ({ ready: true, user: mockUser, error: null, busy: false, googleConfigured: false, mockEnabled: false, saveStatus: "idle", pending: 0 }),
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
  version: ++version, serverNow: new Date().toISOString(), you: 0, roomId: "r1", code: "K7M2QX", roomStatus: "waiting",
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
  mockDuelApi.enabled.mockResolvedValue(true);
  mockDuelApi.ticket.mockResolvedValue("t1");
  mockDuelApi.createRoom.mockResolvedValue({ roomId: "r1", code: "K7M2QX" });
  mockDuelApi.joinRoom.mockResolvedValue({ roomId: "r1", code: "K7M2QX" });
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
    mockDuelApi.enabled.mockResolvedValue(false);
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
    expect(socket().options).toEqual({ auth: { ticket: "t1", roomId: "r1" }, transports: ["websocket"], reconnection: false });
  });

  it("joins with a typed code, and explains a refusal", async () => {
    mockDuelApi.joinRoom.mockRejectedValueOnce(new ApiError(409, "x", "ROOM_FULL"));
    await open();
    await fireEvent.changeText(screen.getByLabelText("Mã phòng"), "k7m 2qx");
    await press("Vào");
    expect(mockDuelApi.joinRoom).toHaveBeenCalledWith("K7M2QX");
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
    expect(socket().options.auth).toEqual({ ticket: "t2", roomId: "r1" });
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
    await push(view({ roomStatus: "in_match", players: [player(0), player(1)], match: match("in_progress", new Date(server + 33_000).toISOString()) }));
    expect(screen.getByText("Trận đã bắt đầu")).toBeTruthy();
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
    mockDuelApi.enabled.mockResolvedValue(true);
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
    expect(socket().options.auth).toEqual({ ticket: "t1", roomId: "r1" });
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

describe("entry from the Ghép chữ map", () => {
  const openMap = async () => { await render(<GhepChuRoute />); await wait(); };

  it("opens the duel when it is switched on", async () => {
    await openMap();
    await press("Đấu với bạn");
    expect(mockRouter.push).toHaveBeenCalledWith("/games/ghep-chu-duel");
  });

  it("appears once the API can be reached again", async () => {
    jest.useFakeTimers();
    mockDuelApi.enabled.mockRejectedValueOnce(new TypeError("offline"));
    await openMap();
    expect(screen.queryByLabelText("Đấu với bạn")).toBeNull();
    await act(async () => { await jest.advanceTimersByTimeAsync(30_000); });
    expect(screen.getByLabelText("Đấu với bạn")).toBeTruthy();
    jest.useRealTimers();
  });

  it.each([[false], [new TypeError("offline")]])("stays hidden otherwise (%p)", async (answer) => {
    if (answer === false) mockDuelApi.enabled.mockResolvedValue(false);
    else mockDuelApi.enabled.mockRejectedValue(answer);
    await openMap();
    expect(screen.getByLabelText("Trộn tất cả")).toBeTruthy();
    expect(screen.queryByLabelText("Đấu với bạn")).toBeNull();
  });
});
