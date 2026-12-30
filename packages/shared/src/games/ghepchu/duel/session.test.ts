import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DuelView } from "./api";
import { createDuelSession, type DuelSessionState, type DuelSocket } from "./session";

class FakeSocket implements DuelSocket {
  readonly sent: { event: string; body: unknown }[] = [];
  closed = false;
  reply: () => Promise<unknown> = async () => ({ ok: true });
  private readonly listeners = new Map<string, (payload: unknown) => void>();

  constructor(readonly auth: { ticket: string; roomId: string }) {}

  on(event: string, listener: (payload: unknown) => void): void { this.listeners.set(event, listener); }
  fire(event: string, payload?: unknown): void { this.listeners.get(event)?.(payload); }
  timeout(): { emitWithAck(event: string, body: unknown): Promise<unknown> } {
    return { emitWithAck: (event, body) => { this.sent.push({ event, body }); return this.reply(); } };
  }
  disconnect(): void { this.closed = true; }
}

const view = (version: number, over: Partial<NonNullable<DuelView["match"]>> | null = null): DuelView => ({
  game: "ghepchu", version, serverNow: "1970-01-01T00:01:00.000Z", you: 0, roomId: "r1", code: "ABCDEF", roomStatus: "waiting",
  settings: { topic: null, size: 10 }, players: [],
  match: over && { matchId: "m1", status: "in_progress", roundIndex: 0, total: 10, phase: "open", deadlineAt: "1970-01-01T00:01:30.000Z", puzzle: null, yourResult: null, openedHints: [], reveal: null, result: null, ...over },
});

let sockets: FakeSocket[];
let states: DuelSessionState[];
let tickets: number;

const make = (getTicket = async () => `t${(tickets += 1)}`) =>
  createDuelSession({
    roomId: "r1",
    getTicket,
    open: (auth) => { const socket = new FakeSocket(auth); sockets.push(socket); return socket; },
    onChange: (state) => states.push(state),
    now: () => 50_000,
  });

const flush = () => vi.advanceTimersByTimeAsync(0);
const socket = () => sockets[sockets.length - 1]!;
const last = () => states[states.length - 1]!;

const online = async () => {
  const session = make();
  session.start();
  await flush();
  socket().fire("duel:state", view(1, {}));
  return session;
};

beforeEach(() => { vi.useFakeTimers(); sockets = []; states = []; tickets = 0; });
afterEach(() => vi.useRealTimers());

describe("duel session", () => {
  it("stops trying when the duel is switched off", async () => {
    make(async () => { throw Object.assign(new Error("not found"), { status: 404 }); }).start();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(last().status).toBe("closed");
    expect(states.filter((s) => s.status === "connecting")).toHaveLength(1);
  });

  it("connects with a ticket and keeps the newest state and the server's clock", async () => {
    await online();
    expect(socket().auth).toEqual({ ticket: "t1", roomId: "r1" });
    expect(last()).toMatchObject({ status: "online", clockOffset: 10_000 });
    socket().fire("duel:state", view(3));
    socket().fire("duel:state", view(2));
    expect(last().view!.version).toBe(3);
  });

  it("reconnects with a new ticket after losing the connection", async () => {
    await online();
    const first = socket();
    first.fire("disconnect", "transport close");
    expect(last().status).toBe("offline");
    await vi.advanceTimersByTimeAsync(1_000);
    expect(socket().auth.ticket).toBe("t2");
    socket().fire("duel:state", view(4));
    first.fire("duel:state", view(9));
    expect(last()).toMatchObject({ status: "online" });
    expect(last().view!.version).toBe(4);
  });

  it("tries again when no ticket can be had", async () => {
    let fail = true;
    make(async () => { if (fail) throw new Error("offline"); return "t"; }).start();
    await flush();
    expect(last().status).toBe("offline");
    fail = false;
    await vi.advanceTimersByTimeAsync(1_000);
    expect(sockets).toHaveLength(1);
  });

  it("gives up when the seat is gone, retries when only the ticket was refused", async () => {
    make().start();
    await flush();
    socket().fire("connect_error", new Error("UNAUTHORIZED"));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(sockets).toHaveLength(2);
    socket().fire("connect_error", new Error("NOT_IN_ROOM"));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sockets).toHaveLength(2);
    expect(last().status).toBe("gone");
  });

  it("stays out when another device took over", async () => {
    await online();
    socket().fire("duel:replaced");
    socket().fire("disconnect", "io server disconnect");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sockets).toHaveLength(1);
    expect(last().status).toBe("replaced");
  });

  it("sends the same actionId when the same word is submitted again after no answer", async () => {
    const session = await online();
    socket().reply = async () => { throw new Error("timeout"); };
    expect(await session.submit(["a"])).toEqual({ ok: false, code: "OFFLINE" });
    socket().reply = async () => ({ ok: true });
    expect(await session.submit(["a"])).toEqual({ ok: true });
    const [one, two] = socket().sent.map((s) => s.body as { actionId: string; matchId: string; roundIndex: number });
    expect(two).toEqual(one);
    expect(one).toMatchObject({ matchId: "m1", roundIndex: 0 });
  });

  it("asks for each new hint with a new actionId", async () => {
    const session = await online();
    await session.hint([null]);
    await session.hint([null]);
    const [one, two] = socket().sent.map((s) => (s.body as { actionId: string }).actionId);
    expect(one).not.toBe(two);
  });

  it("answers OFFLINE, without sending, when not connected", async () => {
    const session = make();
    expect(await session.ready(true)).toEqual({ ok: false, code: "OFFLINE" });
  });

  it("reconnects at once when the app comes back to the front", async () => {
    const session = await online();
    socket().fire("disconnect", "transport close");
    session.resume();
    await flush();
    expect(sockets).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sockets).toHaveLength(2);
  });

  it("closes for good after leaving or stopping", async () => {
    const session = await online();
    expect(await session.leave()).toEqual({ ok: true });
    socket().fire("disconnect", "io client disconnect");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(socket().closed).toBe(true);
    expect(sockets).toHaveLength(1);
  });
});
