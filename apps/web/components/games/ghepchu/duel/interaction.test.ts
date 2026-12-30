// @vitest-environment jsdom
import type { DuelView } from "@ielts/shared";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MapScreen } from "../map-screen";
import { DuelPage } from "../../duel/duel-page";

/** What happens when the player taps: the whole page against a fake server and socket. */

// This file is about Ghép chữ alone, whatever packages the other games have.
vi.mock("../../memory-duel", () => ({ memoryDuelUi: null }));
vi.mock("../../wordsearch-duel", () => ({ wordSearchDuelUi: null }));
vi.mock("../../../../lib/sound", () => ({ playSound: vi.fn(), preloadSounds: vi.fn() }));
vi.mock("../../../../lib/speak", () => ({ speak: vi.fn() }));

type FakeSocket = { fire: (event: string, payload?: unknown) => void; sent: [string, unknown][]; reply: unknown };
const sockets: FakeSocket[] = [];
vi.mock("socket.io-client", () => ({
  io: () => {
    const listeners = new Map<string, (value: unknown) => void>();
    const socket = {
      sent: [] as [string, unknown][], reply: { ok: true } as unknown,
      on: (event: string, listener: (value: unknown) => void) => listeners.set(event, listener),
      fire: (event: string, value?: unknown) => listeners.get(event)?.(value),
      timeout: () => ({ emitWithAck: async (event: string, body: unknown) => { socket.sent.push([event, body]); return socket.reply; } }),
      disconnect: () => undefined,
    };
    sockets.push(socket);
    return socket;
  },
}));

type Answer = { status?: number; body?: unknown };
const ROOM = { roomId: "3f0e1f6a-0000-4000-8000-000000000009", code: "K7M2QX" };
const MATCH_ID = "3f0e1f6a-0000-4000-8000-000000000001";
let routes: Record<string, Answer>;
let calls: [string, unknown][];

const fetchFake = async (url: string, init: RequestInit = {}) => {
  const path = url.replace("/api/games/", "").split("?")[0]!;
  calls.push([path, init.body ? JSON.parse(String(init.body)) : undefined]);
  const answer = routes[path] ?? { status: 404 };
  const status = answer.status ?? 200;
  return { ok: status < 300, status, json: async () => answer.body } as Response;
};

type Player = DuelView["players"][number];
type Match = NonNullable<DuelView["match"]>;
const player = (seat: 0 | 1, over: Partial<Player> = {}): Player => ({
  seat, nickname: seat ? "Mầm 2222" : "Mầm 1111", owner: seat === 0, ready: false, connected: true, graceEndsAt: null, score: 0, submitted: false, hintsLeft: 2, ...over,
});
const inSeconds = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();
let version = 0;
const view = (over: Partial<DuelView> = {}): DuelView => ({
  game: "ghepchu", version: ++version, serverNow: new Date().toISOString(), you: 0, roomId: ROOM.roomId, code: ROOM.code, roomStatus: "waiting",
  settings: { topic: null, size: 10 }, players: [player(0), player(1)], match: null, ...over,
});
const match = (over: Partial<Match> = {}): Match => ({
  matchId: MATCH_ID, status: "in_progress", roundIndex: 0, total: 10, phase: "open", deadlineAt: inSeconds(30),
  puzzle: { length: 3, meaningVi: "con mèo", pos: "n", topic: "animals", slots: ["c", null, null], tiles: ["t", "a"], maxHints: 1 },
  yourResult: null, openedHints: [], reveal: null, result: null, ...over,
});
const finished = (over: Partial<NonNullable<Match["result"]>> = {}) => match({
  status: "completed", phase: "reveal",
  result: { winnerSeat: 0, endReason: "finished", words: [], xpAwarded: 1, dailyXpToday: 1, dailyCap: 20, ...over },
});

const socket = () => sockets[sockets.length - 1]!;
const flush = () => act(async () => { for (let i = 0; i < 10; i += 1) await Promise.resolve(); });
const tap = async (name: string | RegExp) => { fireEvent.click(screen.getByRole("button", { name })); await flush(); };
const push = async (state: DuelView) => { await act(async () => socket().fire("duel:state", state)); };
const sent = () => socket().sent.map(([event]) => event);
const asked = (path: string) => calls.filter(([called]) => called === path).map(([, body]) => body);
const open = async (initialCode = "") => { render(createElement(DuelPage, { game: "ghepchu", initialCode })); await flush(); };
const inRoom = async (state: Partial<DuelView> = {}) => { await open(); await tap("Tạo phòng"); await push(view(state)); };

beforeEach(() => {
  // jsdom has no matchMedia, which the confetti asks about reduced motion.
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  calls = [];
  sockets.length = 0;
  routes = {
    "duel/config": { body: { enabled: true } },
    "duel/rooms": { status: 201, body: ROOM },
    "duel/rooms/join": { body: ROOM },
    "duel/ticket": { status: 201, body: { ticket: "t".repeat(43), expiresAt: inSeconds(60) } },
    "duel/reports": { status: 204 },
    "ghepchu/progress": { body: { hints: 5, hintCap: 10, giftAvailable: false, topics: [] } },
  };
  vi.stubGlobal("fetch", fetchFake);
  window.localStorage.clear();
  window.history.replaceState(null, "", "/games/ghepchu/duel");
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("getting into a room", () => {
  it("creates one with the chosen size and puts its code in the address", async () => {
    await open();
    await tap("15");
    await tap("Tạo phòng");
    expect(asked("duel/rooms")).toEqual([{ size: 15 }]);
    expect(window.location.search).toBe("?code=K7M2QX");
    expect(sockets).toHaveLength(1);
  });

  it("joins with a pasted invite link, and explains a refusal", async () => {
    routes["duel/rooms/join"] = { status: 409, body: { code: "ROOM_FULL" } };
    await open();
    fireEvent.change(screen.getByPlaceholderText("Nhập 6 ký tự"), { target: { value: "https://x.example/games/ghepchu/duel?code=k7m2qx" } });
    await tap("Vào");
    expect(asked("duel/rooms/join")).toEqual([{ code: "K7M2QX", games: ["ghepchu"] }]);
    expect(screen.getByRole("alert").textContent).toContain("đã đủ 2 người");
  });

  it("joins by itself from an invite link, once", async () => {
    await open("K7M2QX");
    expect(asked("duel/rooms/join")).toEqual([{ code: "K7M2QX", games: ["ghepchu"] }]);
    expect(sockets).toHaveLength(1);
  });

  it("offers the way back to an unfinished match", async () => {
    window.localStorage.setItem("ielts-duel-room", "ABCDEF");
    routes["duel/rooms"] = { status: 409, body: { code: "ALREADY_IN_ROOM" } };
    await open();
    await tap("Tạo phòng");
    await tap("Quay lại phòng ABCDEF");
    expect(asked("duel/rooms/join")).toEqual([{ code: "ABCDEF", games: ["ghepchu"] }]);
  });

  it("asks again by itself and on demand when the API cannot be reached", async () => {
    routes["duel/config"] = { status: 503 };
    await open();
    expect(screen.getByText("Chưa kết nối được. Đang thử lại…")).toBeTruthy();
    routes["duel/config"] = { body: { enabled: true } };
    await tap("Thử lại");
    expect(screen.getByRole("button", { name: "Tạo phòng" })).toBeTruthy();
  });

  it("says so when the duel is switched off", async () => {
    routes["duel/config"] = { status: 404 };
    await open();
    expect(screen.getByText(/Chưa vào được chế độ đấu đôi/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tạo phòng" })).toBeNull();
  });
});

describe("in the waiting room", () => {
  it("sends ready for the guest and start for the owner", async () => {
    await inRoom({ you: 1 });
    await tap("Sẵn sàng");
    expect(socket().sent).toEqual([["duel:ready", { ready: true }]]);
    await push(view({ you: 0, players: [player(0), player(1, { ready: true })] }));
    await tap("Bắt đầu");
    expect(sent()).toEqual(["duel:ready", "duel:start"]);
  });

  it("copies the invite link", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText }, onLine: true });
    await inRoom();
    await tap("Sao chép link mời");
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/games/ghepchu/duel?code=K7M2QX`);
    expect(screen.getByRole("button", { name: "Đã sao chép link mời" })).toBeTruthy();
  });

  it("leaves to the lobby and clears the address", async () => {
    await inRoom();
    await tap("Thoát");
    expect(sent()).toEqual(["duel:leave"]);
    expect(screen.getByRole("button", { name: "Tạo phòng" })).toBeTruthy();
    expect(window.location.search).toBe("");
  });
});

describe("during a match", () => {
  const playing = () => inRoom({ roomStatus: "in_match", match: match() });

  it("builds a word with the tiles, takes a letter back and submits once", async () => {
    await playing();
    await tap("t");
    await tap("Chữ t");
    await tap("a");
    await tap("t");
    await tap("Nộp");
    expect(socket().sent).toEqual([["duel:submit", expect.objectContaining({ matchId: MATCH_ID, roundIndex: 0, letters: ["a", "t"] })]]);
  });

  it("takes letters from the keyboard, with Backspace and Enter", async () => {
    await playing();
    for (const key of ["t", "Backspace", "a", "t", "Enter"]) fireEvent.keyDown(window, { key });
    await flush();
    expect(socket().sent).toEqual([["duel:submit", expect.objectContaining({ letters: ["a", "t"] })]]);
  });

  it("asks for a hint and says why when none can be opened", async () => {
    await playing();
    socket().reply = { ok: false, code: "NO_HINTS" };
    await tap(/Mở 1 chữ/);
    expect(sent()).toEqual(["duel:hint"]);
    expect(screen.getByRole("alert").textContent).toContain("hết gợi ý");
  });

  it("asks before leaving, and only then leaves", async () => {
    await playing();
    await tap("Rời trận");
    await tap("Chơi tiếp");
    expect(screen.queryByRole("dialog")).toBeNull();
    await tap("Rời trận");
    fireEvent.click(document.querySelector(".gcd-danger")!);
    await flush();
    expect(sent()).toEqual(["duel:leave"]);
    expect(screen.getByRole("button", { name: "Tạo phòng" })).toBeTruthy();
  });
});

describe("after a match", () => {
  const over = (state: Partial<DuelView> = {}) => inRoom({ match: finished(), ...state });

  it("asks for a rematch, and takes it back when refused", async () => {
    await over();
    socket().reply = { ok: false, code: "NOT_READY" };
    await tap("Đấu lại");
    expect(sent()).toEqual(["duel:rematch"]);
    expect(screen.getByRole("alert").textContent).toContain("Chưa đấu lại được");
    socket().reply = { ok: true };
    await tap("Đấu lại");
    expect(screen.getByRole("button", { name: "Đã mời đấu lại" })).toBeTruthy();
  });

  it("reports and blocks, after which no rematch is offered", async () => {
    await over();
    await tap("Báo cáo hoặc chặn");
    await tap("Chơi gian");
    fireEvent.click(screen.getByRole("checkbox"));
    await tap("Gửi");
    expect(asked("duel/reports")).toEqual([{ matchId: MATCH_ID, block: true, reason: "cheating" }]);
    expect(screen.getByText("Đã chặn. Hai bạn sẽ không gặp lại nhau.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Đấu lại" })).toBeNull();
  });

  it("goes back to the waiting room once the other one has left", async () => {
    await over({ players: [player(0), player(1, { connected: false })] });
    await tap("Về phòng chờ, mời bạn khác");
    expect(screen.getByText("Đang chờ người chơi thứ hai…")).toBeTruthy();
  });
});

describe("when the room is over for this page", () => {
  it("takes the room back from another tab", async () => {
    await inRoom();
    await act(async () => socket().fire("duel:replaced"));
    await tap("Chơi ở đây");
    expect(sockets).toHaveLength(2);
  });

  it.each([
    ["the seat is gone", async () => socket().fire("connect_error", new Error("NOT_IN_ROOM")), /không còn trong phòng này/],
    ["the room expired", async () => socket().fire("duel:state", view({ roomStatus: "expired" })), /Phòng đã đóng/],
  ])("says why: %s", async (_name, happen, text) => {
    await inRoom();
    await act(happen);
    expect(screen.getByText(text)).toBeTruthy();
    await tap("Tạo hoặc vào phòng khác");
    expect(screen.getByRole("button", { name: "Tạo phòng" })).toBeTruthy();
  });

  it("says that the duel was switched off", async () => {
    routes["duel/ticket"] = { status: 404 };
    await open();
    await tap("Tạo phòng");
    expect(screen.getByText(/vừa tạm đóng/)).toBeTruthy();
  });
});

describe("the way in from the Ghép chữ map", () => {
  const map = async () => { render(createElement(MapScreen, { onStart: () => undefined } as never)); await flush(); };

  it("shows only while the duel is on", async () => {
    await map();
    expect(screen.getByText(/Rủ bạn so tài/).getAttribute("href")).toBe("/games/ghepchu/duel");
    cleanup();
    routes["duel/config"] = { body: { enabled: false } };
    await map();
    expect(screen.queryByText(/Rủ bạn so tài/)).toBeNull();
  });
});
