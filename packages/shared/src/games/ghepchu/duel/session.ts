import type { DuelReply, DuelView } from "./api";
import { actionId, clockOffset, newerView } from "./client";

/** A live connection to one room, for web and mobile: tickets, reconnecting and actions. No UI, no socket library. */

/** The part of a socket.io client socket this needs. Create it with `reconnection: false`. */
export type DuelSocket = {
  on(event: string, listener: (payload: unknown) => void): unknown;
  timeout(ms: number): { emitWithAck(event: string, body: unknown): Promise<unknown> };
  disconnect(): unknown;
};

/** `gone`: no seat in the room any more. `replaced`: another device took over. `left`: the player left. `closed`: the duel is switched off. */
export type DuelSessionStatus = "connecting" | "online" | "offline" | "gone" | "replaced" | "left" | "closed";
export type DuelSessionState = { status: DuelSessionStatus; view: DuelView | null; clockOffset: number };
export type DuelSessionReply = DuelReply | { ok: false; code: "OFFLINE" };

export type DuelSessionOptions = {
  roomId: string;
  /** A new single-use ticket, asked for before every connection. */
  getTicket: () => Promise<string>;
  open: (auth: { ticket: string; roomId: string }) => DuelSocket;
  onChange: (state: DuelSessionState) => void;
  now?: () => number;
};

const ACK_TIMEOUT_MS = 5_000;
const MAX_RETRY_MS = 10_000;
const OFFLINE: DuelSessionReply = { ok: false, code: "OFFLINE" };

export const createDuelSession = ({ roomId, getTicket, open, onChange, now = Date.now }: DuelSessionOptions) => {
  let state: DuelSessionState = { status: "connecting", view: null, clockOffset: 0 };
  let socket: DuelSocket | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let failures = 0;
  /** Rises with every connection attempt, so that whatever an older one says later is ignored. */
  let attempt = 0;
  /** The word already submitted, to send the same id again when no answer came back. */
  let sent: { word: string; id: string } | null = null;

  const set = (change: Partial<DuelSessionState>): void => {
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
    socket = open({ ticket, roomId });
    const current = (listener: (payload: unknown) => void) => (payload: unknown) => {
      if (mine === attempt) listener(payload);
    };
    socket.on("duel:state", current((payload) => {
      const view = payload as DuelView;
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

  /** Which word an action is for; null between words. */
  const turn = (): { matchId: string; roundIndex: number } | null => {
    const match = state.view?.match;
    return match ? { matchId: match.matchId, roundIndex: match.roundIndex } : null;
  };

  return {
    start: (): void => void connect(),
    /** Call when the app or tab comes back to the front. */
    resume: (): void => {
      if (state.status === "offline") void connect();
    },
    stop: drop,
    ready: (ready: boolean) => send("duel:ready", { ready }),
    startMatch: () => send("duel:start"),
    rematch: () => send("duel:rematch"),
    submit: async (letters: readonly string[]): Promise<DuelSessionReply> => {
      const at = turn();
      if (!at) return OFFLINE;
      const word = `${at.matchId}:${at.roundIndex}`;
      if (sent?.word !== word) sent = { word, id: actionId() };
      return send("duel:submit", { actionId: sent.id, ...at, letters });
    },
    hint: async (filled: readonly (string | null)[]): Promise<DuelSessionReply> => {
      const at = turn();
      return at ? send("duel:hint", { actionId: actionId(), ...at, filled }) : OFFLINE;
    },
    leave: async (): Promise<DuelSessionReply> => {
      const reply = await send("duel:leave");
      if (reply.ok && !over()) end("left");
      return reply;
    },
  };
};

export type DuelSession = ReturnType<typeof createDuelSession>;
