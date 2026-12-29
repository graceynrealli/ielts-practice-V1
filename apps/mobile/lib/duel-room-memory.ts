import { duelRoomRefSchema, type DuelRoomRef } from "@ielts/shared";

import { deviceStore } from "./storage";

/**
 * The room this device is in, so that a player who closed the app can get back into a running match.
 * The API has no call to ask for it. A room id and its invite code are not secrets.
 */
const KEY = "ielts-duel-room-v1";

export const rememberRoom = (userId: string, room: DuelRoomRef): void => {
  deviceStore.setItem(KEY, JSON.stringify({ userId, ...room })).catch(() => undefined);
};

export const forgetRoom = (): void => {
  deviceStore.removeItem(KEY).catch(() => undefined);
};

export const recallRoom = async (userId: string): Promise<DuelRoomRef | null> => {
  try {
    const saved = JSON.parse((await deviceStore.getItem(KEY)) ?? "null") as { userId?: unknown } | null;
    const room = duelRoomRefSchema.safeParse(saved);
    return saved?.userId === userId && room.success ? room.data : null;
  } catch {
    return null;
  }
};
