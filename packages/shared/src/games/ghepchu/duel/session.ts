import { actionId } from "../../duel/client";
import { createRoomSession, type DuelSessionReply, type SessionOptions, type SessionState, type SessionView } from "../../duel/session";
import type { DuelView } from "./api";

export type { DuelAuth, DuelSessionReply, DuelSessionStatus, DuelSocket } from "../../duel/session";

/** `V` is the view of the game being played; Ghép chữ unless said otherwise. */
export type DuelSessionState<V extends SessionView = DuelView> = SessionState<V>;
export type DuelSessionOptions<V extends SessionView = DuelView> = SessionOptions<V>;

const OFFLINE: DuelSessionReply = { ok: false, code: "OFFLINE" };

/** The room session every game uses (`move` for its own moves), plus Ghép chữ's two. */
export const createDuelSession = <V extends SessionView = DuelView>(options: DuelSessionOptions<V>) => {
  const session = createRoomSession<V>(options);

  /** Which word an action is for; null between words. */
  const turn = (): { matchId: string; roundIndex: number } | null => {
    const match = session.view()?.match as { matchId: string; roundIndex: number } | null | undefined;
    return match ? { matchId: match.matchId, roundIndex: match.roundIndex } : null;
  };

  return {
    ...session,
    submit: async (letters: readonly string[]): Promise<DuelSessionReply> => {
      const at = turn();
      return at ? session.move("duel:submit", `submit:${at.roundIndex}`, { roundIndex: at.roundIndex, letters }) : OFFLINE;
    },
    hint: async (filled: readonly (string | null)[]): Promise<DuelSessionReply> => {
      const at = turn();
      return at ? session.send("duel:hint", { actionId: actionId(), ...at, filled }) : OFFLINE;
    },
  };
};

export type DuelSession<V extends SessionView = DuelView> = ReturnType<typeof createDuelSession<V>>;
