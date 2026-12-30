import type { DuelReply } from "./api";
import { actionId, clockOffset, newerView } from "./client";

/** A live connection to one room, for web and mobile: tickets, reconnecting and actions. No UI, no socket library. */

/** The part of a socket.io client socket this needs. Create it with `reconnection: false`. */
export type DuelSocket = {
  on(event: string, listener: (payload: unknown) => void): unknown;
  timeout(ms: number): { emitWithAck(event: string, body: unknown): Promise<unknown> };
  disconnect(): unknown;
};

/** What the session itself reads of a state; the rest belongs to the game. */
export type SessionView = { roomId: string; version: number; serverNow: string; match: { matchId: string } | null };

/** `gone`: no seat in the room any more. `replaced`: another device took over. `left`: the player left. `closed`: the duel is switched off. */
export type DuelSessionStatus = "connecting" | "online" | "offline" | "gone" | "replaced" | "left" | "closed";
export type SessionState<V extends SessionView> = { status: DuelSessionStatus; view: V | null; clockOffset: number };
export type DuelSessionReply = DuelReply | { ok: false; code: "OFFLINE" };
export type DuelAuth = { ticket: string; roomId: string; games?: string[] };

export type SessionOptions<V extends SessionView> = {
  roomId: string;
  /** The games this build can show; left out, the server assumes only Ghép chữ. */
  games?: readonly string[];
  /** A new single-use ticket, asked for before every connection. */
  getTicket: () => Promise<string>;
  open: (auth: DuelAuth) => DuelSocket;
  onChange: (state: SessionState<V>) => void;
  now?: () => number;
};

const ACK_TIMEOUT_MS = 5_000;
const MAX_RETRY_MS = 10_000;
const OFFLINE: DuelSessionReply = { ok: false, code: "OFFLINE" };

export const createRoomSession = <V extends SessionView>({ roomId, games, getTicket, open, onChange, now = Date.now }: SessionOptions<V>) => {
  let state: SessionState<V> = { status: "connecting", view: null, clockOffset: 0 };
  let socket: DuelSocket | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let failures = 0;
  /** Rises with every connection attempt, so that whatever an older one says later is ignored. */
  let attempt = 0;
  /** The ids of this match's moves, to send the same one again when no answer came back. */
  let sent: { matchId: string; ids: Map<string, string> } | null = null;

  const set = (change: Partial<SessionState<V>>): void => {
    state = { ...state, ...change };
    onChange(state);
  };

  const over = (): boolean => state.status === "gone" || state.status === "replaced" || state.status === "left" || state.status === "closed";

  const drop = (): void => {
    attempt += 1;
    if (retry) clearTimeout(retry);
    retry = null;
    socket?.disconnect();
    socket = null;
  };

  const end = (status: DuelSessionStatus): void => {
    drop();
    set({ status });
  };

  const lost = (): void => {
    drop();
    failures += 1;
    set({ status: "offline" });
    retry = setTimeout(() => void connect(), Math.min(MAX_RETRY_MS, 1_000 * 2 ** (failures - 1)));
  };

  const connect = async (): Promise<void> => {
    drop();
    const mine = attempt;
    set({ status: "connecting" });
    let ticket: string;
    try {
      ticket = await getTicket();
    } catch (error) {
      // Every duel endpoint answers 404 while the feature is off.
      if (mine !== attempt) return;
      if ((error as { status?: number }).status === 404) end("closed");
      else lost();
      return;
    }
    if (mine !== attempt) return;
    socket = open({ ticket, roomId, ...(games ? { games: [...games] } : {}) });
    const current = (listener: (payload: unknown) => void) => (payload: unknown) => {
      if (mine === attempt) listener(payload);
    };
    socket.on("duel:state", current((payload) => {
      // A server of before the other duels names no game: it only has Ghép chữ.
      const view = { game: "ghepchu", ...(payload as object) } as unknown as V;
      failures = 0;
      set({ status: "online", view: newerView(state.view, view), clockOffset: clockOffset(view.serverNow, now()) });
    }));
    socket.on("duel:replaced", current(() => end("replaced")));
    socket.on("disconnect", current(() => lost()));
    socket.on("connect_error", current((error) => {
      if (error instanceof Error && error.message === "NOT_IN_ROOM") end("gone");
      else lost();
    }));
  };

  const send = async (event: string, body: object = {}): Promise<DuelSessionReply> => {
    if (!socket || state.status !== "online") return OFFLINE;
    try {
      return (await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, body)) as DuelReply;
    } catch {
      return OFFLINE;
    }
  };

  /** A move in the running match. The same `key` sends the same actionId, so a resend counts once. */
  const move = async (event: string, key: string, body: object): Promise<DuelSessionReply> => {
    const matchId = state.view?.match?.matchId;
    if (!matchId) return OFFLINE;
    if (sent?.matchId !== matchId) sent = { matchId, ids: new Map() };
    const id = sent.ids.get(key) ?? actionId();
    sent.ids.set(key, id);
    return send(event, { ...body, matchId, actionId: id });
  };

  return {
    start: (): void => void connect(),
    /** Call when the app or tab comes back to the front. */
    resume: (): void => {
      if (state.status === "offline") void connect();
    },
    stop: drop,
    view: (): V | null => state.view,
    send,
    move,
    ready: (ready: boolean) => send("duel:ready", { ready }),
    startMatch: () => send("duel:start"),
    rematch: () => send("duel:rematch"),
    leave: async (): Promise<DuelSessionReply> => {
      const reply = await send("duel:leave");
      if (reply.ok && !over()) end("left");
      return reply;
    },
  };
};

export type RoomSession<V extends SessionView = SessionView> = ReturnType<typeof createRoomSession<V>>;
