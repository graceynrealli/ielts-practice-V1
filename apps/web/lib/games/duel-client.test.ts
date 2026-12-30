import type { DuelSessionState, DuelView } from "@ielts/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameApiError } from "./client";
import {
  DUEL_PATH, avatarText, createRoom, duelAckText, duelErrorText, duelStage, getDuelEnabled, getTicket, invitePath, isAlreadyInRoom, joinRoom,
  lastRoom, normalizeCode, realtimeUrl, rememberRoom, reportOpponent, roomSeats,
} from "./duel-client";
import { createMemoryStorage } from "../memory-storage";

const answer = (body: unknown, status = 200): void => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
};

afterEach(() => vi.unstubAllGlobals());

describe("room codes and links", () => {
  it("upper-cases and drops what is not in the alphabet", () => {
    expect(normalizeCode(" k7m-2qx ")).toBe("K7M2QX");
    expect(normalizeCode("IO01ab")).toBe("AB");
    expect(normalizeCode("ABCDEFGH")).toBe("ABCDEF");
  });
  it("puts a whole code in the invite path and nothing else", () => {
    expect(invitePath("K7M2QX")).toBe("/games/ghepchu/duel?code=K7M2QX");
    expect(invitePath("K7")).toBe(DUEL_PATH);
    expect(invitePath(null)).toBe(DUEL_PATH);
  });
});

describe("a pasted invite link", () => {
  it("gives only its code", () => {
    expect(normalizeCode("https://app.example/games/ghepchu/duel?code=K7M2QX")).toBe("K7M2QX");
    expect(normalizeCode("Vào đi: https://app.example/games/ghepchu/duel?fbclid=abc&code=k7m2qx&x=1 nhé")).toBe("K7M2QX");
  });
  it("gives nothing when the link has no code", () => {
    expect(normalizeCode("https://app.example/games/ghepchu/duel")).toBe("");
  });
});

describe("the last room of this device", () => {
  it("is remembered as a whole code only", () => {
    const storage = createMemoryStorage();
    expect(lastRoom(storage)).toBeNull();
    rememberRoom("K7M2QX", storage);
    expect(lastRoom(storage)).toBe("K7M2QX");
    storage.setItem("ielts-duel-room", "junk");
    expect(lastRoom(storage)).toBeNull();
  });
  it("does without storage that refuses", () => {
    const broken = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); }, removeItem: () => undefined };
    expect(() => rememberRoom("K7M2QX", broken)).not.toThrow();
    expect(lastRoom(broken)).toBeNull();
  });
  it("is offered when the API says a match is still running", () => {
    expect(isAlreadyInRoom(new GameApiError(409, "x", "ALREADY_IN_ROOM"))).toBe(true);
    expect(isAlreadyInRoom(new GameApiError(409, "x", "ROOM_FULL"))).toBe(false);
  });
});

describe("avatarText", () => {
  it("draws an avatar as the first letter of the nickname", () => {
    expect(avatarText("Mầm 4821")).toBe("M");
    expect(avatarText("Bạn")).toBe("B");
  });
});

describe("realtimeUrl", () => {
  it("prefers the realtime URL, then the API URL, then localhost", () => {
    expect(realtimeUrl("https://rt.example/", "https://api.example")).toBe("https://rt.example");
    expect(realtimeUrl("", "https://api.example/")).toBe("https://api.example");
    expect(realtimeUrl(undefined, undefined)).toBe("http://localhost:3001");
  });
});

describe("HTTP calls through the BFF", () => {
  it("reads whether the duel is on", async () => {
    answer({ enabled: true });
    await expect(getDuelEnabled()).resolves.toBe(true);
    expect(vi.mocked(fetch).mock.calls[0]?.[0]).toBe("/api/games/duel/config");
    answer({ enabled: false });
    await expect(getDuelEnabled()).resolves.toBe(false);
    answer({ message: "Not found" }, 404);
    await expect(getDuelEnabled()).resolves.toBe(false);
  });
  it("does not take a failure for a switched-off duel", async () => {
    answer({ message: "Bad gateway" }, 502);
    await expect(getDuelEnabled()).rejects.toThrow();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("network"))));
    await expect(getDuelEnabled()).rejects.toThrow();
  });
  it("creates and joins a room", async () => {
    answer({ roomId: "r", code: "K7M2QX", game: "ghepchu" }, 201);
    await expect(createRoom({ size: 10, topic: "food" })).resolves.toEqual({ roomId: "r", code: "K7M2QX", game: "ghepchu" });
    expect(vi.mocked(fetch).mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ size: 10, topic: "food" }));
    answer({ roomId: "r", code: "K7M2QX" });
    await joinRoom("K7M2QX");
    expect(vi.mocked(fetch).mock.calls[0]?.[0]).toBe("/api/games/duel/rooms/join");
  });
  it("sends a report, which is answered with no content", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    await expect(reportOpponent({ matchId: "m", block: true })).resolves.toBeUndefined();
    expect(vi.mocked(fetch).mock.calls[0]?.[0]).toBe("/api/games/duel/reports");
    expect(vi.mocked(fetch).mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ matchId: "m", block: true }));
  });
  it("returns the ticket string", async () => {
    answer({ ticket: "t1", expiresAt: "2026-01-01T00:00:00.000Z" }, 201);
    await expect(getTicket()).resolves.toBe("t1");
  });
});

describe("messages", () => {
  const say = (status: number, code?: string): string => duelErrorText(new GameApiError(status, "x", code));
  it("has its own sentence for each refusal", () => {
    const all = [say(404, "ROOM_NOT_FOUND"), say(409, "ROOM_FULL"), say(409, "NOT_ENOUGH_WORDS"), say(409, "ALREADY_IN_ROOM"), say(429), say(404), say(500)];
    expect(new Set(all).size).toBe(all.length);
    expect(all[0]).toContain("Không tìm thấy phòng");
    expect(all[4]).toContain("1 phút");
    expect(duelErrorText(new TypeError("network"))).toBe(say(500));
  });
  it("explains a refused socket action", () => {
    expect(duelAckText({ ok: true })).toBeNull();
    expect(duelAckText({ ok: false, code: "OFFLINE" })).toContain("mạng");
    expect(duelAckText({ ok: false, code: "NOT_READY" })).toContain("Sẵn sàng");
    expect(duelAckText({ ok: false, code: "INVALID" })).not.toBeNull();
    const play = (["TOO_LATE", "NO_HINTS", "WORD_LIMIT", "ALREADY_SUBMITTED", "INCOMPLETE", "INVALID"] as const).map((code) => duelAckText({ ok: false, code }));
    expect(new Set(play).size).toBe(play.length);
  });
});

const player = (seat: 0 | 1, extra: Partial<DuelView["players"][number]> = {}): DuelView["players"][number] => ({
  seat, nickname: seat === 0 ? "Mầm 1111" : "Mầm 2222", owner: seat === 0, ready: false, connected: true, graceEndsAt: null, score: 0, submitted: false, hintsLeft: 2, ...extra,
});
const view = (extra: Partial<DuelView> = {}): DuelView => ({
  game: "ghepchu", version: 1, serverNow: "2026-01-01T00:00:00.000Z", you: 0, roomId: "r", code: "K7M2QX", roomStatus: "waiting",
  settings: { topic: null, size: 10 }, players: [player(0)], match: null, ...extra,
});
const match = (status: NonNullable<DuelView["match"]>["status"]): NonNullable<DuelView["match"]> => ({
  matchId: "m", status, roundIndex: 0, total: 10, phase: "open", deadlineAt: "2026-01-01T00:00:03.000Z", puzzle: null, yourResult: null, openedHints: [], reveal: null, result: null,
});
const state = (status: DuelSessionState["status"], v: DuelView | null): DuelSessionState => ({ status, view: v, clockOffset: 0 });

describe("duelStage", () => {
  it("follows the session when there is no room to show", () => {
    expect(duelStage(state("connecting", null))).toBe("connecting");
    expect(duelStage(state("offline", null))).toBe("offline");
    expect(duelStage(state("gone", view()))).toBe("gone");
    expect(duelStage(state("replaced", view()))).toBe("replaced");
    expect(duelStage(state("left", view()))).toBe("left");
    expect(duelStage(state("closed", null))).toBe("off");
    expect(duelStage(state("closed", view()))).toBe("off");
  });
  it("follows the room and the match", () => {
    expect(duelStage(state("online", view()))).toBe("waiting");
    expect(duelStage(state("offline", view()))).toBe("waiting");
    expect(duelStage(state("online", view({ roomStatus: "expired" })))).toBe("closed");
    expect(duelStage(state("online", view({ roomStatus: "in_match", match: match("countdown") })))).toBe("countdown");
    expect(duelStage(state("online", view({ roomStatus: "in_match", match: match("in_progress") })))).toBe("match");
    expect(duelStage(state("online", view({ match: match("completed") })))).toBe("match");
  });
});

describe("roomSeats", () => {
  it("lets the owner start only when the guest is connected and ready", () => {
    expect(roomSeats(view())).toMatchObject({ isOwner: true, other: null, canStart: false });
    expect(roomSeats(view({ players: [player(0), player(1)] })).canStart).toBe(false);
    expect(roomSeats(view({ players: [player(0), player(1, { ready: true, connected: false })] })).canStart).toBe(false);
    expect(roomSeats(view({ players: [player(0), player(1, { ready: true })] })).canStart).toBe(true);
  });
  it("tells the guest apart", () => {
    const seats = roomSeats(view({ you: 1, players: [player(0), player(1, { ready: true })] }));
    expect(seats).toMatchObject({ isOwner: false, canStart: false });
    expect(seats.me?.ready).toBe(true);
    expect(seats.other?.nickname).toBe("Mầm 1111");
  });
});
