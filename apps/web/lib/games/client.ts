import { firstWinSchema } from "@ielts/shared";
import type { FirstWin, GameKind, GameTopic, GhepChuGiftResult, GhepChuHint, GhepChuHintResult, GhepChuProgress, RoundCheckResult, RoundCreated, RoundResult, RoundStart, TopicsResult } from "@ielts/shared";
import { SESSION_EXPIRED_EVENT } from "../gate";

export class GameApiError extends Error {
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message);
  }
}

/** The API has not been redeployed yet: web and API ship separately. */
export class OutdatedApiError extends Error {}

/** A call to /api/games/...: a 401 ends the session, any other failure is a GameApiError. */
export const gameCall = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const res = await fetch(`/api/games/${path}`, { credentials: "same-origin", cache: "no-store", ...init });
  if (res.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { code?: unknown } | null;
    throw new GameApiError(res.status, `games/${path} responded ${res.status}`, typeof body?.code === "string" ? body.code : undefined);
  }
  // 204 No Content has nothing to read.
  return (res.status === 204 ? undefined : await res.json()) as T;
};

export const gamePost = <T>(path: string, body: unknown): Promise<T> => gameCall(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export type RoundOptions = Omit<RoundStart, "game">;

export const startRound = async (game: GameKind, options: RoundOptions = {}): Promise<RoundCreated> => {
  const round = await gamePost<RoundCreated>("rounds", { game, ...options });
  if (round.game === "memory" && !Array.isArray(round.boards)) throw new OutdatedApiError("memory round without boards");
  if (round.game === "wordsearch" && !Array.isArray(round.grid.entries)) throw new OutdatedApiError("word search round without entries");
  if (round.game === "ghepchu" && typeof round.puzzles[0]?.word !== "string") throw new OutdatedApiError("ghép chữ round without words");
  return round;
};
/** The first-ván bonus of today; throws when the API cannot say (an older one answers 404). */
export const getFirstWin = async (): Promise<FirstWin> => firstWinSchema.parse(await gameCall("first-win"));
export const getTopics = async (): Promise<GameTopic[]> => (await gameCall<TopicsResult>("topics")).topics;
export const checkWord = (roundId: string, index: number, letters: string[], attempt: number): Promise<RoundCheckResult> => gamePost(`rounds/${roundId}/check`, { index, letters, attempt });
export const takeWordHint = (roundId: string, hint: GhepChuHint): Promise<GhepChuHintResult> => gamePost(`rounds/${roundId}/hint`, hint);
export const revealWord = (roundId: string, index: number): Promise<{ revealed: true }> => gamePost(`rounds/${roundId}/reveal`, { index });
const tzOffsetMinutes = (): number => -new Date().getTimezoneOffset();
export const getGhepChuProgress = (): Promise<GhepChuProgress> => gameCall(`ghepchu/progress?tzOffsetMinutes=${tzOffsetMinutes()}`);
export const claimGhepChuGift = (): Promise<GhepChuGiftResult> => gamePost("ghepchu/gift", { tzOffsetMinutes: tzOffsetMinutes() });
export const completeRound = (roundId: string, body: Record<string, unknown>): Promise<RoundResult> =>
  gamePost(`rounds/${roundId}/complete`, { tzOffsetMinutes: tzOffsetMinutes(), ...body });

/** What the learner reads when a round cannot start. */
export const startErrorText = (error: unknown): string => {
  if (error instanceof OutdatedApiError) return "Game đang được cập nhật. Bạn thử lại sau ít phút nhé.";
  return error instanceof GameApiError && error.status === 409 ? "Chưa đủ từ vựng cho game này. Bạn quay lại sau nhé!" : "Không tải được ván chơi. Kiểm tra mạng rồi thử lại.";
};
