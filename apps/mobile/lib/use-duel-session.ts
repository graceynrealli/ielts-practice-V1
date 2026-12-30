import { createDuelSession, type DuelGame, type DuelRoomView, type DuelSession, type DuelSessionState } from "@ielts/shared";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { duelApi } from "./duel-api";
import { openDuelSocket } from "./duel-socket";

const CONNECTING: DuelSessionState<DuelRoomView> = { status: "connecting", view: null, clockOffset: 0 };

/** The live connection to one room, for as long as the caller is on screen. `restart` connects afresh. */
export function useDuelSession(roomId: string, games: readonly DuelGame[]): { state: DuelSessionState<DuelRoomView>; session: DuelSession<DuelRoomView> | null; restart: () => void } {
  const [state, setState] = useState<DuelSessionState<DuelRoomView>>(CONNECTING);
  const [session, setSession] = useState<DuelSession<DuelRoomView> | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setState(CONNECTING);
    const created = createDuelSession<DuelRoomView>({ roomId, games, getTicket: duelApi.ticket, open: openDuelSocket, onChange: setState });
    setSession(created);
    created.start();
    const appState = AppState.addEventListener("change", (next) => {
      if (next === "active") created.resume();
    });
    return () => {
      appState.remove();
      created.stop();
    };
  }, [roomId, games, attempt]);

  return { state, session, restart: () => setAttempt((n) => n + 1) };
}
