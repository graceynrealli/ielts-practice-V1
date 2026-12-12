import { createApiClient } from "@ielts/shared";
import { tokenStore } from "./token-store";

// EXPO_PUBLIC_* is inlined at bundle time. On a real phone use the computer's LAN IP, not localhost.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

export const api = createApiClient({
  baseUrl: API_URL,
  getTokens: tokenStore.readTokens,
  // New tokens after a refresh are stored; null means the refresh token was rejected: sign out.
  onTokens: async (tokens) => {
    if (tokens) await tokenStore.writeTokens(tokens);
    else await tokenStore.endSession();
  },
});
