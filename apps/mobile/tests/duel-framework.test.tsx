import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import MemoryDuelRoute from "../app/games/memory-duel";
import DuelRoute from "../app/games/ghep-chu-duel";
import WordSearchDuelRoute from "../app/games/tim-tu-duel";
import { DuelEntry } from "../components/games/duel/entry";
import { ghepChuAckMessage } from "../components/games/ghepchu/duel/ack";
import { inviteMessage } from "../components/games/duel/invite";
import { ackMessage, httpMessage } from "../components/games/duel/messages";
import { SHOWABLE_GAMES, showableGames } from "../components/games/duel/registry";
import { recallRoom, rememberRoom } from "../lib/duel-room-memory";
import { ApiError } from "@ielts/shared";

const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: () => true };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter, Stack: { Screen: () => null } }));
jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));

/** Both packages are stand-ins, whatever the game folders hold: Lật thẻ has one here and Tìm từ has none. */
jest.mock("../components/games/wordsearch-duel", () => ({ wordSearchDuelUi: null }));
jest.mock("../components/games/memory-duel", () => ({
  memoryDuelUi: {
    title: "Đấu Lật thẻ", tagline: "Lật theo lượt", loadTopics: async () => [], Options: null, defaultOptions: null,
    createInput: (topic: string | null) => ({ game: "memory", ...(topic ? { topic } : {}) }),
    settingsSummary: (_view: unknown, topic: string) => `${topic} · 8 cặp`,
    rulesText: "Trúng cặp thì lật tiếp.", leaveWarning: "Chưa lật thẻ nào thì trận bị hủy.",
    Match: () => null,
  },
}));

const mockDuelApi = { enabled: jest.fn(), ticket: jest.fn(), createRoom: jest.fn(), joinRoom: jest.fn(), report: jest.fn() };
jest.mock("../lib/duel-api", () => ({ duelApi: new Proxy({}, { get: (_t, name: string) => (...args: unknown[]) => (mockDuelApi as Record<string, jest.Mock>)[name]!(...args) }) }));
jest.mock("../lib/api", () => ({ API_URL: "http://api.test", api: { getGhepChuProgress: async () => ({ topics: [] }) } }));
jest.mock("../lib/session", () => ({ useSession: () => ({ ready: true, user: { id: "u1" }, refreshXp: () => undefined }) }));

type MockListener = (value: unknown) => void;
type Fake = { options: { auth: unknown }; fire: (event: string, payload?: unknown) => void };
const mockSockets: Fake[] = [];
jest.mock("socket.io-client", () => ({
  io: (_url: string, options: { auth: unknown }) => {
    const listeners = new Map<string, MockListener>();
    const socket = {
      options,
      on: (event: string, listener: MockListener) => listeners.set(event, listener),
      fire: (event: string, value?: unknown) => listeners.get(event)?.(value),
      timeout: () => ({ emitWithAck: async () => ({ ok: true }) }),
      disconnect: () => undefined,
    };
    mockSockets.push(socket);
    return socket;
  },
}));

const flags = (memory: boolean, wordsearch = false) => ({ ghepchu: true, memory, wordsearch });
const wait = () => act(async () => { await Promise.resolve(); });

beforeEach(async () => {
  await AsyncStorage.clear();
  mockSockets.length = 0;
  mockRouter.push.mockReset();
  for (const mock of Object.values(mockDuelApi)) mock.mockReset();
  mockDuelApi.enabled.mockResolvedValue(flags(true));
  mockDuelApi.ticket.mockResolvedValue("t1");
  mockDuelApi.joinRoom.mockResolvedValue({ roomId: "r1", code: "K7M2QX", game: "memory" });
  mockDuelApi.createRoom.mockResolvedValue({ roomId: "r1", code: "K7M2QX", game: "memory" });
});

describe("what this build can show", () => {
  it("leaves out the games without a screen package", () => {
    expect(showableGames({ ghepchu: {}, memory: null, wordsearch: null })).toEqual(["ghepchu"]);
    expect(SHOWABLE_GAMES).toEqual(["ghepchu", "memory"]);
  });
});

describe("rooms of the other games", () => {
  it("opens the room's own game from another game's lobby (AC-K5)", async () => {
    await render(<DuelRoute />);
    await wait();
    await fireEvent.changeText(screen.getByLabelText("Mã phòng"), "K7M2QX");
    await fireEvent.press(screen.getByLabelText("Vào"));
    await wait();
    expect(mockDuelApi.joinRoom).toHaveBeenCalledWith("K7M2QX", ["ghepchu", "memory"]);
    expect(mockSockets[0]!.options.auth).toMatchObject({ games: ["ghepchu", "memory"] });
    await act(async () => mockSockets[0]!.fire("duel:state", {
      game: "memory", version: 1, serverNow: new Date().toISOString(), you: 0, roomId: "r1", code: "K7M2QX", roomStatus: "waiting",
      settings: { topic: null }, players: [{ seat: 0, nickname: "Mầm 1111", owner: true, ready: false, connected: true, graceEndsAt: null, score: 0 }], match: null,
    }));
    expect(screen.getByText("Trộn chủ đề · 8 cặp")).toBeTruthy();
  });

  it("creates a room of the screen's game", async () => {
    await render(<MemoryDuelRoute />);
    await wait();
    expect(screen.getByText("Đấu Lật thẻ")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Tạo phòng"));
    await wait();
    expect(mockDuelApi.createRoom).toHaveBeenCalledWith({ game: "memory" });
  });

  it("says a game without a screen is not open", async () => {
    mockDuelApi.enabled.mockResolvedValue(flags(true, true));
    await render(<WordSearchDuelRoute />);
    await wait();
    expect(screen.getByText("Đấu online đang tạm tắt.")).toBeTruthy();
  });

  it("does not open a switched-off game's lobby for the saved room of another game", async () => {
    mockDuelApi.enabled.mockResolvedValue(flags(false));
    rememberRoom("u1", { roomId: "r1", code: "K7M2QX", game: "ghepchu" });
    await render(<MemoryDuelRoute />);
    await wait();
    expect(screen.getByText("Đấu online đang tạm tắt.")).toBeTruthy();
    expect(screen.queryByLabelText("Tạo phòng")).toBeNull();
  });

  it("offers the way back to a saved room of the switched-off game itself", async () => {
    mockDuelApi.enabled.mockResolvedValue(flags(false));
    rememberRoom("u1", { roomId: "r1", code: "K7M2QX", game: "memory" });
    await render(<MemoryDuelRoute />);
    await wait();
    expect(screen.getByLabelText("Quay lại phòng K7M2QX")).toBeTruthy();
  });

  it("remembers the game of the room", async () => {
    rememberRoom("u1", { roomId: "r1", code: "K7M2QX", game: "memory" });
    await wait();
    await expect(recallRoom("u1")).resolves.toEqual({ roomId: "r1", code: "K7M2QX", game: "memory" });
  });
});

describe("the way in (AC-K9)", () => {
  it("opens the game's duel while its switch is on", async () => {
    await render(<DuelEntry game="memory" />);
    await wait();
    await fireEvent.press(screen.getByLabelText(/Rủ bạn so tài/));
    expect(mockRouter.push).toHaveBeenCalledWith("/games/memory-duel");
  });

  it("is hidden while the switch is off", async () => {
    mockDuelApi.enabled.mockResolvedValue(flags(false));
    await render(<DuelEntry game="memory" />);
    await wait();
    expect(screen.queryByLabelText(/Rủ bạn so tài/)).toBeNull();
  });

  it("is hidden for a game without a screen, without asking", async () => {
    await render(<DuelEntry game="wordsearch" />);
    await wait();
    expect(screen.queryByLabelText(/Rủ bạn so tài/)).toBeNull();
    expect(mockDuelApi.enabled).not.toHaveBeenCalled();
  });
});

describe("invites and refusals", () => {
  it("names the game, links its page and asks for a new app", () => {
    const memory = inviteMessage("K7M2QX", "https://ielts.example", "memory");
    expect(memory).toContain("Đấu Lật thẻ");
    expect(memory).toContain("https://ielts.example/games/memory/duel?code=K7M2QX");
    expect(memory).toContain("app bản mới nhất, hoặc chơi trên web");
    expect(inviteMessage("K7M2QX", "https://ielts.example", "wordsearch")).toContain("/games/wordsearch/duel?code=K7M2QX");
    expect(inviteMessage("K7M2QX", undefined)).not.toContain("bản mới nhất");
  });

  it("has its own sentence for each new refusal", () => {
    const fallback = ackMessage({ ok: false, code: "INVALID" });
    const texts = (["GAME_DISABLED", "NOT_YOUR_TURN", "CARD_UNAVAILABLE", "NO_WORD", "WORD_TAKEN"] as const).map((code) => ackMessage({ ok: false, code }));
    expect(texts).not.toContain(fallback);
    expect(new Set(texts).size).toBe(texts.length);
    expect(httpMessage(new ApiError(409, "x", "GAME_DISABLED"))).toContain("tạm đóng");
  });

  it("speaks of no particular game, while Ghép chữ keeps its own words", () => {
    for (const code of ["TOO_LATE", "WRONG_ROUND"] as const) {
      expect(ackMessage({ ok: false, code })).not.toMatch(/(^|\s)[Tt]ừ(\s|\.|$)/);
      expect(ackMessage({ ok: false, code }, { [code]: "câu riêng" })).toBe("câu riêng");
    }
    expect(ghepChuAckMessage({ ok: false, code: "TOO_LATE" })).toBe("Hết giờ rồi, không kịp nữa.");
    expect(ghepChuAckMessage({ ok: false, code: "WRONG_ROUND" })).toBe("Từ này đã qua rồi.");
  });
});
