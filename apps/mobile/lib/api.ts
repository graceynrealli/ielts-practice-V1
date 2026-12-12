import { createApiClient } from "@ielts/shared";

// EXPO_PUBLIC_* is inlined at bundle time. On a real phone use the computer's LAN IP, not localhost.
const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

// Signed out for now: no tokens (login arrives in T009-4).
export const api = createApiClient({ baseUrl });
