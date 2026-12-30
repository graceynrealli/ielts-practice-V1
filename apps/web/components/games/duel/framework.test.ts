// @vitest-environment jsdom
import type { DuelRoomView } from "@ielts/shared";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gateRedirect, returnPath } from "../../../lib/gate";
import { duelAckText, duelErrorText, invitePath } from "../../../lib/games/duel-client";
import { ghepChuAckText, hintProblem } from "../../../lib/games/duel-match";
import { GameApiError } from "../../../lib/games/client";
import { DuelPage } from "./duel-page";
import { DuelEntry } from "./entry";
import { SHOWABLE_GAMES, showableGames } from "./registry";

/** The frame around the games: which package shows, what the client says it can show, and the ways in. */

vi.mock("../../../lib/sound", () => ({ playSound: vi.fn(), preloadSounds: vi.fn() }));
vi.mock("../../../lib/speak", () => ({ speak: vi.fn() }));

/** Both packages are stand-ins, whatever the game folders hold: Lật thẻ has one here and Tìm từ has none. */
vi.mock("../wordsearch-duel", () => ({ wordSearchDuelUi: null }));
vi.mock("../memory-duel", async () => {
  const { createElement: h } = await import("react");
  return {
    memoryDuelUi: {
      title: "Đấu Lật thẻ", tagline: "Lật theo lượt", loadTopics: async () => [], Options: null, defaultOptions: null,
      createInput: (topic: string | null) => ({ game: "memory", ...(topic ? { topic } : {}) }),
      settingsSummary: (_view: unknown, topic: string) => `${topic} · 8 cặp`,
      rulesText: "Trúng cặp thì lật tiếp.", leaveWarning: "Chưa lật thẻ nào thì trận được huỷ.",
      Match: () => h("p", null, "bàn lật thẻ"),
    },
  };
});

type Auth = { auth: unknown };
const sockets: { options: Auth; fire: (event: string, payload?: unknown) => void }[] = [];
vi.mock("socket.io-client", () => ({
  io: (_url: string, options: Auth) => {
    const listeners = new Map<string, (value: unknown) => void>();
    const socket = {
      options,
      on: (event: string, listener: (value: unknown) => void) => listeners.set(event, listener),
      fire: (event: string, value?: unknown) => listeners.get(event)?.(value),
      timeout: () => ({ emitWithAck: async () => ({ ok: true }) }),
      disconnect: () => undefined,
    };
    sockets.push(socket);
    return socket;
  },
}));

type Answer = { status?: number; body?: unknown };
let routes: Record<string, Answer>;
let calls: [string, unknown][];
const fetchFake = async (url: string, init: RequestInit = {}) => {
  const path = url.replace("/api/games/", "").split("?")[0]!;
  calls.push([path, init.body ? JSON.parse(String(init.body)) : undefined]);
  const answer = routes[path] ?? { status: 404 };
  const status = answer.status ?? 200;
  return { ok: status < 300, status, json: async () => answer.body } as Response;
};
const asked = (path: string) => calls.filter(([called]) => called === path).map(([, body]) => body);
const flush = () => act(async () => { for (let i = 0; i < 10; i += 1) await Promise.resolve(); });
const config = (memory: boolean, wordsearch = false, enabled = true) => ({ body: { enabled, games: { ghepchu: enabled, memory, wordsearch } } });

const room = (game: string) => ({ roomId: "3f0e1f6a-0000-4000-8000-000000000009", code: "K7M2QX", game });
const waiting = (): DuelRoomView => ({
  game: "memory", version: 1, serverNow: new Date().toISOString(), you: 0, roomId: room("memory").roomId, code: "K7M2QX", roomStatus: "waiting",
  settings: { topic: null }, players: [{ seat: 0, nickname: "Mầm 1111", owner: true, ready: false, connected: true, graceEndsAt: null, score: 0 }], match: null,
});

beforeEach(() => {
  calls = [];
  sockets.length = 0;
  routes = {
    "duel/config": config(true),
    "duel/rooms/join": { body: room("memory") },
    "duel/ticket": { status: 201, body: { ticket: "t".repeat(43), expiresAt: new Date().toISOString() } },
    "ghepchu/progress": { body: { hints: 5, hintCap: 10, giftAvailable: false, topics: [] } },
  };
  vi.stubGlobal("fetch", fetchFake);
  window.localStorage.clear();
  window.history.replaceState(null, "", "/games/ghepchu/duel");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("what this build can show", () => {
  it("leaves out the games without a screen package", () => {
    expect(showableGames({ ghepchu: {}, memory: null, wordsearch: null })).toEqual(["ghepchu"]);
    expect(SHOWABLE_GAMES).toEqual(["ghepchu", "memory"]);
  });
});

describe("a code of another game (AC-K5)", () => {
  it("opens that game's room in place and moves the address to it", async () => {
    render(createElement(DuelPage, { game: "ghepchu", initialCode: "K7M2QX" }));
    await flush();
    expect(asked("duel/rooms/join")).toEqual([{ code: "K7M2QX", games: ["ghepchu", "memory"] }]);
    expect(window.location.pathname + window.location.search).toBe("/games/memory/duel?code=K7M2QX");
    expect(sockets[0]?.options.auth).toMatchObject({ games: ["ghepchu", "memory"] });
    await act(async () => sockets[0]!.fire("duel:state", waiting()));
    expect(screen.getByText("Trộn tất cả · 8 cặp")).toBeTruthy();
    expect(screen.getByText("Trúng cặp thì lật tiếp.")).toBeTruthy();
  });

  it("creates a room of the page's game", async () => {
    routes["duel/rooms"] = { status: 201, body: room("memory") };
    render(createElement(DuelPage, { game: "memory", initialCode: "" }));
    await flush();
    expect(screen.getByRole("heading", { name: "Đấu Lật thẻ" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Tạo phòng" }));
    await flush();
    expect(asked("duel/rooms")).toEqual([{ game: "memory" }]);
  });

  it("says a game without a screen is not open", async () => {
    routes["duel/config"] = config(true, true);
    render(createElement(DuelPage, { game: "wordsearch", initialCode: "" }));
    await flush();
    expect(screen.getByText(/Chưa vào được chế độ đấu đôi/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tạo phòng" })).toBeNull();
  });

  it("keeps the lobby shut for a switched-off game, but lets an invite through to the server", async () => {
    routes["duel/config"] = config(false);
    render(createElement(DuelPage, { game: "memory", initialCode: "" }));
    await flush();
    expect(screen.getByText(/Chưa vào được chế độ đấu đôi/)).toBeTruthy();
    cleanup();
    render(createElement(DuelPage, { game: "memory", initialCode: "K7M2QX" }));
    await flush();
    expect(asked("duel/rooms/join")).toHaveLength(1);
  });
});

describe("the way in (AC-K9)", () => {
  const entry = async (game: "ghepchu" | "memory" | "wordsearch") => {
    render(createElement(DuelEntry, { game }));
    await flush();
    return screen.queryByRole("link", { name: /Rủ bạn so tài/ });
  };

  it("links to the game's duel while its switch is on", async () => {
    expect((await entry("memory"))?.getAttribute("href")).toBe("/games/memory/duel");
  });
  it("is hidden while the switch is off", async () => {
    routes["duel/config"] = config(false);
    expect(await entry("memory")).toBeNull();
  });
  it("is hidden for a game without a screen, without asking", async () => {
    routes["duel/config"] = config(true, true);
    expect(await entry("wordsearch")).toBeNull();
    expect(calls).toEqual([]);
  });
});

describe("links and sentences", () => {
  it("builds each game's invite link", () => {
    expect(invitePath("K7M2QX", "memory")).toBe("/games/memory/duel?code=K7M2QX");
    expect(invitePath("K7M2QX", "wordsearch")).toBe("/games/wordsearch/duel?code=K7M2QX");
  });

  it("comes back after sign-in to the three duel pages and nothing else", () => {
    for (const path of ["/games/ghepchu/duel", "/games/memory/duel", "/games/wordsearch/duel"]) {
      const invite = `${path}?code=K7M2QX`;
      expect(gateRedirect(path, false, "?code=K7M2QX")).toBe(`/welcome?next=${encodeURIComponent(invite)}`);
      expect(returnPath(`?next=${encodeURIComponent(invite)}`)).toBe(invite);
    }
    for (const next of ["/games/memory", "/games/ban-chu/duel", "/games/constructor/duel"]) {
      expect(returnPath(`?next=${encodeURIComponent(next)}`)).toBe("/roadmap");
    }
  });

  it("has its own sentence for each new refusal", () => {
    const fallback = duelAckText({ ok: false, code: "INVALID" });
    const texts = (["GAME_DISABLED", "NOT_YOUR_TURN", "CARD_UNAVAILABLE", "NO_WORD", "WORD_TAKEN"] as const).map((code) => duelAckText({ ok: false, code }));
    expect(texts).not.toContain(fallback);
    expect(new Set(texts).size).toBe(texts.length);
    expect(duelErrorText(new GameApiError(409, "x", "GAME_DISABLED"))).toContain("tạm đóng");
  });

  it("speaks of no particular game, while Ghép chữ keeps its own words", () => {
    for (const code of ["TOO_LATE", "WRONG_ROUND"] as const) {
      expect(duelAckText({ ok: false, code })).not.toMatch(/(^|\s)từ(\s|\.|$)/);
      expect(duelAckText({ ok: false, code }, { [code]: "câu riêng" })).toBe("câu riêng");
    }
    expect(ghepChuAckText({ ok: false, code: "TOO_LATE" })).toBe("Hết giờ từ này rồi.");
    expect(ghepChuAckText({ ok: false, code: "WRONG_ROUND" })).toBe("Trận đã sang từ khác.");
    expect(hintProblem({ ok: false, code: "TOO_LATE" }, { opened: 0, maxHints: 1 })).toBe("Hết giờ từ này rồi.");
  });
});
