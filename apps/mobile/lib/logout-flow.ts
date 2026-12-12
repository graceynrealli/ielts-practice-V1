import { ApiError } from "@ielts/shared";
import { clearDeviceData } from "./merge-guest";
import type { KeyValueStore } from "./storage";
import { flushQueue, readQueue, type SendJob } from "./sync-queue";

export const LOGOUT_FLUSH_TIMEOUT_MS = 5000;
export const LOGOUT_ERROR_MESSAGE = "Không đăng xuất được. Hãy kiểm tra mạng rồi thử lại. Dữ liệu của bạn vẫn được giữ.";

export const unsentMessage = (count: number): string =>
  `Còn ${count} kết quả chưa lưu lên máy chủ. Đăng xuất sẽ mất chúng.`;

/** Tries to send waiting jobs for up to `timeoutMs`; returns how many are still unsent. Never throws. */
export const flushBeforeLogout = async (
  store: KeyValueStore,
  send: SendJob,
  timeoutMs: number = LOGOUT_FLUSH_TIMEOUT_MS,
): Promise<number> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      flushQueue(store, send),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
      }),
    ]);
  } catch {
    // Network trouble: fall through and count what is left.
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
  return (await readQueue(store)).length;
};

export type LogoutOutcome = "done" | "cancelled" | "failed";

export interface LogoutDeps {
  store: KeyValueStore;
  send: SendJob;
  /** Asks the learner whether to sign out although `count` results are unsent. */
  confirmUnsent: (count: number) => Promise<boolean>;
  /** POST /auth/logout. Resolves when the server revoked (or already forgot) the session. */
  revoke: () => Promise<void>;
  /** Removes the tokens from secure storage. */
  clearTokens: () => Promise<void>;
  flushTimeoutMs?: number;
}

/** A 4xx other than 408/429 means the server no longer knows this session: nothing left to revoke. */
const sessionAlreadyGone = (error: unknown): boolean =>
  error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429;

/**
 * Flush waiting results, ask if some remain, end the session on the server, and only then clear this device.
 * On a network error nothing is cleared, so the learner keeps the data and can try again.
 */
export const performLogout = async (deps: LogoutDeps): Promise<LogoutOutcome> => {
  const unsent = await flushBeforeLogout(deps.store, deps.send, deps.flushTimeoutMs);
  if (unsent > 0 && !(await deps.confirmUnsent(unsent))) return "cancelled";
  try {
    await deps.revoke();
  } catch (error) {
    if (!sessionAlreadyGone(error)) return "failed";
  }
  await deps.clearTokens();
  await clearDeviceData(deps.store);
  return "done";
};
