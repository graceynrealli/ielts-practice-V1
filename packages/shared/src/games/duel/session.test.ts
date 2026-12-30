import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRoomSession, type DuelSocket } from "./session";

type Auth = { ticket: string; roomId: string; games?: string[] };
class FakeSocket implements DuelSocket {
  readonly sent: { event: string; body: Record<string, unknown> }[] = [];
  reply: () => Promise<unknown> = async () => ({ ok: true });
  private readonly listeners = new Map<string, (payload: unknown) => void>();

  constructor(readonly auth: Auth) {}

  on(event: string, listener: (payload: unknown) => void): void { this.listeners.set(event, listener); }
  fire(event: string, payload?: unknown): void { this.listeners.get(event)?.(payload); }
  timeout(): { emitWithAck(event: string, body: unknown): Promise<unknown> } {
    return { emitWithAck: (event, body) => { this.sent.push({ event, body: body as Record<string, unknown> }); return this.reply(); } };
  }
  disconnect(): void {}
}

let socket: FakeSocket;
const view = (matchId: string) => ({ version: 1, serverNow: "1970-01-01T00:00:00.000Z", roomId: "r1", match: { matchId } });

const online = async (games?: string[]) => {
  const session = createRoomSession({
    roomId: "r1",
    ...(games ? { games } : {}),
    getTicket: async () => "t",
    open: (auth) => (socket = new FakeSocket(auth)),
    onChange: () => {},
  });
  session.start();
  await vi.advanceTimersByTimeAsync(0);
  socket.fire("duel:state", view("m1"));
  return session;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("duel session for any game", () => {
  it("tells the server which games it can show", async () => {
    await online(["ghepchu", "memory"]);
    expect(socket.auth).toEqual({ ticket: "t", roomId: "r1", games: ["ghepchu", "memory"] });
  });

  it("reads a view from a server of before, which names no game, as Ghép chữ", async () => {
    const session = await online();
    // `view` carries no `game`, like the previous API's.
    expect(session.view()).toMatchObject({ game: "ghepchu" });
    socket.fire("duel:state", { ...view("m1"), version: 2, game: "memory" });
    expect(session.view()).toMatchObject({ game: "memory" });
  });

  it("adds the match and one actionId per key to a move, keeping it for a resend", async () => {
    const session = await online();
    socket.reply = async () => { throw new Error("timeout"); };
    expect(await session.move("duel:flip", "3:5", { turn: 3, position: 5 })).toEqual({ ok: false, code: "OFFLINE" });
    socket.reply = async () => ({ ok: true });
    await session.move("duel:flip", "3:5", { turn: 3, position: 5 });
    await session.move("duel:flip", "3:6", { turn: 3, position: 6 });
    const [first, again, other] = socket.sent.map((s) => s.body);
    expect(first).toEqual({ turn: 3, position: 5, matchId: "m1", actionId: expect.any(String) });
    expect(again).toEqual(first);
    expect(other!["actionId"]).not.toBe(first!["actionId"]);
  });

  it("takes a new actionId in a new match", async () => {
    const session = await online();
    await session.move("duel:claim", "a", {});
    socket.fire("duel:state", { ...view("m2"), version: 2 });
    await session.move("duel:claim", "a", {});
    const [first, second] = socket.sent.map((s) => s.body);
    expect(second!["matchId"]).toBe("m2");
    expect(second!["actionId"]).not.toBe(first!["actionId"]);
  });

  it("sends nothing while there is no match", async () => {
    const session = await online();
    socket.fire("duel:state", { ...view("m1"), version: 2, match: null });
    expect(await session.move("duel:claim", "a", {})).toEqual({ ok: false, code: "OFFLINE" });
    expect(socket.sent).toHaveLength(0);
  });
});
