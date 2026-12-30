/**
 * The duel's HTTP calls. The shared API client has no methods for them yet; once it does, replace
 * this file with those. Token refresh stays with the shared client, which rotates tokens one at a time.
 */
import { ApiError, duelConfigSchema, duelRoomRefSchema, duelTicketSchema, type DuelConfig, type DuelCreateRoom, type DuelGame, type DuelReportInput, type DuelRoomRef } from "@ielts/shared";

import { api, API_URL } from "./api";
import { tokenStore } from "./token-store";

const call = async <T>(path: string, schema: { parse: (data: unknown) => T }, method: "GET" | "POST", body?: object): Promise<T> => {
  const send = async (): Promise<Response> => {
    const tokens = await tokenStore.readTokens();
    if (!tokens) throw new ApiError(401, "Not signed in");
    return fetch(`${API_URL.replace(/\/+$/, "")}/games/duel${path}`, {
      method,
      headers: { Accept: "application/json", Authorization: `Bearer ${tokens.accessToken}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  };
  let response = await send();
  if (response.status === 401) {
    // Any signed-in call of the client refreshes an expired token.
    await api.getMe();
    response = await send();
  }
  // A 204 has no body; its schema expects none.
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = (json as { code?: unknown } | null)?.code;
    throw new ApiError(response.status, `API /games/duel${path} responded ${response.status}`, typeof code === "string" ? code : undefined);
  }
  return schema.parse(json);
};

export const duelApi = {
  /** Which games can be played as a duel. */
  enabled: async (): Promise<DuelConfig["games"]> => (await call("/config", duelConfigSchema, "GET")).games,
  ticket: async (): Promise<string> => (await call("/ticket", duelTicketSchema, "POST")).ticket,
  createRoom: (room: DuelCreateRoom): Promise<DuelRoomRef> => call("/rooms", duelRoomRefSchema, "POST", room),
  report: (report: DuelReportInput): Promise<void> => call("/reports", { parse: () => undefined }, "POST", report),
  /** `games` are the ones this build can show; left out, the server assumes only Ghép chữ. */
  joinRoom: (code: string, games?: readonly DuelGame[]): Promise<DuelRoomRef> => call("/rooms/join", duelRoomRefSchema, "POST", { code, ...(games ? { games } : {}) }),
};
