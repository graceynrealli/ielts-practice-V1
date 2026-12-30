"use client";

import { createDuelSession, type DuelGame, type DuelRoomView, type DuelSession, type DuelSessionState } from "@ielts/shared";
import { useEffect, useState } from "react";
import { getTicket, openDuelSocket } from "../../../lib/games/duel-client";

const CONNECTING: DuelSessionState<DuelRoomView> = { status: "connecting", view: null, clockOffset: 0 };

/** The live connection to one room, for as long as the component is on screen. */
export const useDuelSession = (roomId: string, games: readonly DuelGame[]) => {
  const [state, setState] = useState<DuelSessionState<DuelRoomView>>(CONNECTING);
  const [session, setSession] = useState<DuelSession<DuelRoomView> | null>(null);

  useEffect(() => {
    const created = createDuelSession<DuelRoomView>({ roomId, games, getTicket, open: openDuelSocket, onChange: setState });
    setSession(created);
    created.start();
    // Phones freeze hidden tabs: do not wait for the retry timer when the player comes back.
    const resume = () => {
      if (document.visibilityState === "visible") created.resume();
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      created.stop();
    };
  }, [roomId, games]);

  return { state, session };
};
