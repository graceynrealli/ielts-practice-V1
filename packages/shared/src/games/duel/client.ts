/** What web and mobile need for any duel, with no UI and no socket. */

/** States can arrive out of order around a reconnect: keep the newest one of a room. */
export const newerView = <T extends { roomId: string; version: number }>(current: T | null, incoming: T): T =>
  current && current.roomId === incoming.roomId && current.version > incoming.version ? current : incoming;

/** Add this to the device clock to get the server's. */
export const clockOffset = (serverNow: string, receivedAt: number): number => Date.parse(serverNow) - receivedAt;

export const secondsLeft = (deadlineAt: string, offset: number, now: number): number =>
  Math.max(0, Math.ceil((Date.parse(deadlineAt) - (now + offset)) / 1000));

/** A v4 uuid. It only has to tell one action from another, so Math.random is enough (React Native has no randomUUID). */
export const actionId = (): string =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 3) | 8).toString(16);
  });
