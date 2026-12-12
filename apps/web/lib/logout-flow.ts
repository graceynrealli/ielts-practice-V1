import type { StorageLike } from "./local-store";
import { clearDeviceData } from "./merge-guest";
import { flushQueue, readQueue, type SendJob } from "./sync-queue";

export const LOGOUT_FLUSH_TIMEOUT_MS = 5000;
export const LOGOUT_ERROR_MESSAGE = "Không đăng xuất được. Hãy kiểm tra mạng rồi thử lại. Dữ liệu của bạn vẫn được giữ.";

export const unsentMessage = (count: number): string =>
  `Còn ${count} kết quả chưa lưu lên máy chủ. Đăng xuất sẽ mất chúng.`;

/** Tries to send waiting jobs for up to `timeoutMs`; returns how many are still unsent. Never throws. */
export const flushBeforeLogout = async (
  storage: StorageLike,
  send: SendJob,
  timeoutMs: number = LOGOUT_FLUSH_TIMEOUT_MS,
): Promise<number> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      flushQueue(storage, send),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
      }),
    ]);
  } catch {
    // Network trouble: fall through and count what is left.
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
  return readQueue(storage).length;
};

/** Clears device data only when the server really ended the session. */
export const logoutAndClear = async (storage: StorageLike, logout: () => Promise<boolean>): Promise<boolean> => {
  let ok = false;
  try {
    ok = await logout();
  } catch {
    ok = false;
  }
  if (ok) clearDeviceData(storage);
  return ok;
};
