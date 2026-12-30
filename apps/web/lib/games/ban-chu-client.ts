import { banChuRoundSchema, type BanChuConfig, type BanChuResult, type BanChuRound } from "@ielts/shared";
import { SESSION_EXPIRED_EVENT } from "../gate";
import { GameApiError } from "./client";

const call = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const res = await fetch(`/api/games/ban-chu/${path}`, { credentials: "same-origin", cache: "no-store", ...init });
  if (res.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  if (!res.ok) throw new GameApiError(res.status, `games/ban-chu/${path} responded ${res.status}`);
  return (await res.json()) as T;
};

export const getBanChuConfig = (): Promise<BanChuConfig> => call("config");
export const startBanChu = async (): Promise<BanChuRound> => banChuRoundSchema.parse(await call("rounds", { method: "POST" }));
export const completeBanChu = (roundId: string, correctWordIds: string[], seenWordIds: string[]): Promise<BanChuResult> =>
  call(`rounds/${roundId}/complete`, {
    method: "POST",
    // The result still arrives when the learner leaves the page while it is being sent.
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correctWordIds, seenWordIds, tzOffsetMinutes: -new Date().getTimezoneOffset(), supportsConfiguredXp: true }),
  });

/** What the learner reads when a ván cannot start. */
export const banChuStartError = (error: unknown): { text: string; retry: boolean } => {
  if (error instanceof GameApiError && error.status === 409) return { text: "Chưa đủ từ cho game này.", retry: false };
  if (error instanceof GameApiError && error.status === 404) return { text: "Game đang tắt. Bạn quay lại sau nhé!", retry: false };
  return { text: "Không tải được ván chơi. Kiểm tra mạng rồi thử lại.", retry: true };
};
