import type { DuelAuth, DuelSocket } from "@ielts/shared";
import { io } from "socket.io-client";

import { API_URL } from "./api";

/** One connection attempt; reconnecting (with a new ticket) is the session's job. */
export const openDuelSocket = (auth: DuelAuth): DuelSocket =>
  io(`${API_URL.replace(/\/+$/, "")}/duel`, { auth, transports: ["websocket"], reconnection: false });
