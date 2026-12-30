import { z, type ZodType, type ZodTypeDef } from "zod";
import {
  attemptCreatedSchema,
  attemptSummarySchema,
  authTokensSchema,
  meSchema,
  progressEntrySchema,
  progressPutResultSchema,
  roadmapSchema,
  statsSchema,
  type AttemptCreate,
  type AttemptCreated,
  type AttemptSummary,
  type AuthTokens,
  type Me,
  type ProgressEntry,
  type ProgressPutResult,
  type ProgressUpdate,
  type Roadmap,
  type Stats,
} from "./api";
import {
  memoryRoundSchema,
  roundResultSchema,
  topicsResultSchema,
  wordSearchRoundCreatedSchema,
  type GameTopic,
  type MemoryRound,
  type RoundComplete,
  type RoundResult,
  type WordSearchRoundCreated,
} from "./games/classic-api";
import {
  banChuConfigSchema,
  banChuResultSchema,
  banChuRoundSchema,
  type BanChuComplete,
  type BanChuConfig,
  type BanChuResult,
  type BanChuRound,
} from "./games/ban-chu/api";
import { firstWinSchema, type FirstWin } from "./games/xp-config";
import type { WordSearchLevel } from "./games/wordsearch/levels";
import {
  ghepChuCheckResultSchema,
  ghepChuGiftResultSchema,
  ghepChuHintResultSchema,
  ghepChuProgressSchema,
  ghepChuRevealResultSchema,
  ghepChuRoundSchema,
  type GhepChuGiftResult,
  type GhepChuHint,
  type GhepChuHintResult,
  type GhepChuProgress,
  type GhepChuRound,
  type RoundCheckResult,
} from "./games/ghepchu/api";
import { lessonSchema, type Lesson } from "./lesson";
import { xpValuesSchema, type XpValues } from "./xp";
import type { Track } from "./index";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The `code` of the error body, when the API sends one. */
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

import {
  courseAwardSchema, courseDeckSchema, courseDeckSummarySchema, courseLessonSchema, courseProgressSchema, courseQuizResultSchema,
  type CourseAward, type CourseDeck, type CourseDeckSummary, type CourseLesson, type CourseProgress, type CourseQuizResult, type CourseQuizSubmit,
} from "./course/schema";

export type ApiClientOptions = {
  baseUrl: string;
  /** Defaults to the global fetch (web, React Native, Node 18+). */
  fetch?: FetchLike;
  /** Returns the current tokens, or null when signed out. */
  getTokens?: () => AuthTokens | null | Promise<AuthTokens | null>;
  /** Called with new tokens after a refresh, or null when the refresh failed (caller should sign out). */
  onTokens?: (tokens: AuthTokens | null) => void | Promise<void>;
};

type RequestOptions = { method?: string; body?: unknown; auth?: boolean };

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

export const createApiClient = (options: ApiClientOptions) => {
  const baseUrl = trimSlash(options.baseUrl);
  const doFetch: FetchLike = options.fetch ?? ((input, init) => fetch(input, init));

  const send = (path: string, opts: RequestOptions, accessToken: string | null): Promise<Response> => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
    const init: RequestInit = { method: opts.method ?? "GET", headers };
    if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
    return doFetch(`${baseUrl}${path}`, init);
  };

  const parseBody = async <T>(res: Response, path: string, schema: ZodType<T, ZodTypeDef, unknown>): Promise<T> => {
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new ApiError(res.status, `API ${path} returned a non-JSON body`);
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new ApiError(res.status, `API ${path} returned an unexpected shape: ${parsed.error.message}`);
    }
    return parsed.data;
  };

  // Single-flight: the server rotates refresh tokens, so concurrent 401s must share one refresh call.
  let inflightRefresh: Promise<AuthTokens> | null = null;

  const refreshTokens = (current: AuthTokens): Promise<AuthTokens> => {
    if (!inflightRefresh) {
      const run = doRefresh(current).finally(() => {
        if (inflightRefresh === run) inflightRefresh = null;
      });
      inflightRefresh = run;
    }
    return inflightRefresh;
  };

  // Only a definitive rejection of the refresh token ends the session. Network errors, 5xx and 429
  // are transient: keep the tokens so the user can retry later.
  const REFRESH_REJECTED = new Set([400, 401, 403]);

  const doRefresh = async (current: AuthTokens): Promise<AuthTokens> => {
    const res = await send("/auth/refresh", { method: "POST", body: { refreshToken: current.refreshToken } }, null);
    if (REFRESH_REJECTED.has(res.status)) {
      await options.onTokens?.(null);
      throw new ApiError(401, "Session expired");
    }
    if (!res.ok) throw new ApiError(res.status, `API /auth/refresh responded ${res.status}`);
    const fresh = await parseBody(res, "/auth/refresh", authTokensSchema);
    await options.onTokens?.(fresh);
    return fresh;
  };

  /** Performs the request; returns the raw OK response, or the 404 response when allowed. */
  const request = async (path: string, opts: RequestOptions = {}, allow404 = false): Promise<Response> => {
    let tokens: AuthTokens | null = null;
    if (opts.auth) {
      tokens = (await options.getTokens?.()) ?? null;
      if (!tokens) throw new ApiError(401, "Not signed in");
    }
    let res = await send(path, opts, tokens?.accessToken ?? null);
    if (res.status === 401 && tokens) {
      // Another request may have refreshed already (refresh tokens rotate): reuse its token, never refresh twice.
      const latest = (await options.getTokens?.()) ?? null;
      const next = latest && latest.accessToken !== tokens.accessToken ? latest : await refreshTokens(tokens);
      res = await send(path, opts, next.accessToken);
    }
    if (res.ok || (allow404 && res.status === 404)) return res;
    const body = (await res.json().catch(() => null)) as { code?: unknown } | null;
    throw new ApiError(res.status, `API ${path} responded ${res.status}`, typeof body?.code === "string" ? body.code : undefined);
  };

  const getJson = async <T>(path: string, schema: ZodType<T, ZodTypeDef, unknown>, opts: RequestOptions = {}): Promise<T> =>
    parseBody(await request(path, opts), path, schema);

  const query = (params: Record<string, string | number | undefined>): string => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value !== undefined) search.set(key, String(value));
    const text = search.toString();
    return text ? `?${text}` : "";
  };

  return {
    getRoadmap: (track: Track): Promise<Roadmap> => getJson(`/roadmap${query({ track })}`, roadmapSchema),

    getLesson: async (slug: string): Promise<Lesson | null> => {
      const path = `/lessons/${encodeURIComponent(slug)}`;
      const res = await request(path, {}, true);
      if (res.status === 404) return null;
      return parseBody(res, path, lessonSchema);
    },

    loginWithGoogle: (idToken: string): Promise<AuthTokens> =>
      getJson("/auth/google", authTokensSchema, { method: "POST", body: { idToken } }),

    refresh: (refreshToken: string): Promise<AuthTokens> =>
      getJson("/auth/refresh", authTokensSchema, { method: "POST", body: { refreshToken } }),

    logout: async (refreshToken: string): Promise<void> => {
      await request("/auth/logout", { method: "POST", body: { refreshToken } });
    },

    getMe: (): Promise<Me> => getJson("/me", meSchema, { auth: true }),

    getProgress: (): Promise<ProgressEntry[]> =>
      getJson("/me/progress", z.array(progressEntrySchema), { auth: true }),

    putProgress: (lessonId: string, update: ProgressUpdate): Promise<ProgressPutResult> =>
      getJson(`/me/progress/${encodeURIComponent(lessonId)}`, progressPutResultSchema, {
        method: "PUT",
        body: update,
        auth: true,
      }),

    postAttempt: (attempt: AttemptCreate): Promise<AttemptCreated> =>
      getJson("/me/attempts", attemptCreatedSchema, { method: "POST", body: attempt, auth: true }),

    /** Public (no sign-in): XP per difficulty for "tối đa +X XP" and guest XP (AC45). */
    getXpConfig: (): Promise<XpValues> => getJson("/xp-config", xpValuesSchema),

    startMemoryRound: (): Promise<MemoryRound> =>
      getJson("/games/rounds", memoryRoundSchema, { method: "POST", body: { game: "memory" }, auth: true }),

    /** Leave `level` out for easy, and `topic` out (or null) to mix every topic. 409: not enough words. */
    startWordSearchRound: (options: { level?: WordSearchLevel; topic?: string | null } = {}): Promise<WordSearchRoundCreated> =>
      getJson("/games/rounds", wordSearchRoundCreatedSchema, {
        method: "POST",
        body: { game: "wordsearch", level: options.level, topic: options.topic ?? undefined },
        auth: true,
      }),

    /** Leave `topic` out to mix every topic; `reviewOf` deals the weak words of a finished ván instead. */
    startGhepChuRound: (options: { size?: number; topic?: string; reviewOf?: string } = {}): Promise<GhepChuRound> =>
      getJson("/games/rounds", ghepChuRoundSchema, { method: "POST", body: { game: "ghepchu", ...options }, auth: true }),
    checkGhepChuWord: (roundId: string, check: { index: number; letters: string[]; attempt: number }): Promise<RoundCheckResult> =>
      getJson(`/games/rounds/${encodeURIComponent(roundId)}/check`, ghepChuCheckResultSchema, { method: "POST", body: check, auth: true }),
    takeGhepChuHint: (roundId: string, hint: GhepChuHint): Promise<GhepChuHintResult> =>
      getJson(`/games/rounds/${encodeURIComponent(roundId)}/hint`, ghepChuHintResultSchema, { method: "POST", body: hint, auth: true }),
    revealGhepChuWord: async (roundId: string, index: number): Promise<void> => {
      await getJson(`/games/rounds/${encodeURIComponent(roundId)}/reveal`, ghepChuRevealResultSchema, { method: "POST", body: { index }, auth: true });
    },
    getGhepChuProgress: (tzOffsetMinutes: number): Promise<GhepChuProgress> =>
      getJson(`/games/ghepchu/progress${query({ tzOffsetMinutes })}`, ghepChuProgressSchema, { auth: true }),
    claimGhepChuGift: (tzOffsetMinutes: number): Promise<GhepChuGiftResult> =>
      getJson("/games/ghepchu/gift", ghepChuGiftResultSchema, { method: "POST", body: { tzOffsetMinutes }, auth: true }),

    getGameTopics: async (): Promise<GameTopic[]> => (await getJson("/games/topics", topicsResultSchema, { auth: true })).topics,

    completeRound: (roundId: string, result: RoundComplete): Promise<RoundResult> =>
      getJson(`/games/rounds/${encodeURIComponent(roundId)}/complete`, roundResultSchema, { method: "POST", body: result, auth: true }),

    /** Today's first-ván bonus. Answers 404 on an API from before FEAT-032. */
    getFirstWin: (): Promise<FirstWin> => getJson("/games/first-win", firstWinSchema, { auth: true }),

    /** Public: whether Bắn chữ is switched on. */
    getBanChuConfig: (): Promise<BanChuConfig> => getJson("/games/ban-chu/config", banChuConfigSchema),

    /** 409: not enough words. */
    startBanChuRound: (): Promise<BanChuRound> => getJson("/games/ban-chu/rounds", banChuRoundSchema, { method: "POST", auth: true }),

    completeBanChuRound: (roundId: string, result: BanChuComplete): Promise<BanChuResult> =>
      getJson(`/games/ban-chu/rounds/${encodeURIComponent(roundId)}/complete`, banChuResultSchema, { method: "POST", body: result, auth: true }),

    /** Vocabulary course (FEAT-031). */
    getCourseDecks: (): Promise<CourseDeckSummary[]> => getJson("/course/decks", z.array(courseDeckSummarySchema)),
    getCourseDeck: (deckId: string): Promise<CourseDeck> => getJson(`/course/decks/${encodeURIComponent(deckId)}`, courseDeckSchema),
    getCourseLesson: (lessonId: string): Promise<CourseLesson> => getJson(`/course/lessons/${encodeURIComponent(lessonId)}`, courseLessonSchema),
    getCourseProgress: (): Promise<CourseProgress[]> => getJson("/me/course", z.array(courseProgressSchema), { auth: true }),
    completeCourseCards: (lessonId: string, version: number): Promise<CourseAward> =>
      getJson(`/me/course/${encodeURIComponent(lessonId)}/cards`, courseAwardSchema, { method: "POST", body: { version }, auth: true }),
    submitCourseQuiz: (lessonId: string, submit: CourseQuizSubmit): Promise<CourseQuizResult> =>
      getJson(`/me/course/${encodeURIComponent(lessonId)}/quiz`, courseQuizResultSchema, { method: "POST", body: submit, auth: true }),

    getAttempts: (params: { lessonId?: string; limit?: number } = {}): Promise<AttemptSummary[]> =>
      getJson(`/me/attempts${query(params)}`, z.array(attemptSummarySchema), { auth: true }),

    getStats: (params: { tzOffsetMinutes?: number } = {}): Promise<Stats> =>
      getJson(`/me/stats${query(params)}`, statsSchema, { auth: true }),
  };
};

export type ApiClient = ReturnType<typeof createApiClient>;
