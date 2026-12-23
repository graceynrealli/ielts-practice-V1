import type { GameKind, GameTopic, RoundCheckResult, RoundCreated, RoundResult, RoundStart, TopicsResult } from "@ielts/shared";
import { SESSION_EXPIRED_EVENT } from "../gate";

export class GameApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/** The API has not been redeployed yet: web and API ship separately. */
export class OutdatedApiError extends Error {}

const call = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const res = await fetch(`/api/games/${path}`, { credentials: "same-origin", cache: "no-store", ...init });
  if (res.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  if (!res.ok) throw new GameApiError(res.status, `games/${path} responded ${res.status}`);
  return (await res.json()) as T;
};

const post = <T>(path: string, body: unknown): Promise<T> => call(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export type RoundOptions = Omit<RoundStart, "game">;

export const startRound = async (game: GameKind, options: RoundOptions = {}): Promise<RoundCreated> => {
  const round = await post<RoundCreated>("rounds", { game, ...options });
  if (round.game === "memory" && !Array.isArray(round.boards)) throw new OutdatedApiError("memory round without boards");
  if (round.game === "wordsearch" && !Array.isArray(round.grid.entries)) throw new OutdatedApiError("word search round without entries");
  return round;
};
export const getTopics = async (): Promise<GameTopic[]> => (await call<TopicsResult>("topics")).topics;
export const checkWord = (roundId: string, index: number, letters: string[]): Promise<RoundCheckResult> => post(`rounds/${roundId}/check`, { index, letters });
export const completeRound = (roundId: string, body: Record<string, unknown>): Promise<RoundResult> =>
  post(`rounds/${roundId}/complete`, { tzOffsetMinutes: -new Date().getTimezoneOffset(), ...body });

/** What the learner reads when a round cannot start. */
export const startErrorText = (error: unknown): string => {
  if (error instanceof OutdatedApiError) return "Game đang được cập nhật. Bạn thử lại sau ít phút nhé.";
  return error instanceof GameApiError && error.status === 409 ? "Chưa đủ từ vựng cho game này. Bạn quay lại sau nhé!" : "Không tải được ván chơi. Kiểm tra mạng rồi thử lại.";
};
