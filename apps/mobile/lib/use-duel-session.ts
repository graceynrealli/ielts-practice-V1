import { createDuelSession, type DuelSession, type DuelSessionState } from "@ielts/shared";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { duelApi } from "./duel-api";
import { openDuelSocket } from "./duel-socket";

const CONNECTING: DuelSessionState = { status: "connecting", view: null, clockOffset: 0 };

/** The live connection to one room, for as long as the caller is on screen. */
export function useDuelSession(roomId: string): { state: DuelSessionState; session: DuelSession | null } {
  const [state, setState] = useState<DuelSessionState>(CONNECTING);
  const [session, setSession] = useState<DuelSession | null>(null);

  useEffect(() => {
    const created = createDuelSession({ roomId, getTicket: duelApi.ticket, open: openDuelSocket, onChange: setState });
    setSession(created);
    created.start();
    const appState = AppState.addEventListener("change", (next) => {
      if (next === "active") created.resume();
    });
    return () => {
      appState.remove();
      created.stop();
    };
  }, [roomId]);

  return { state, session };
}
