import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { ApiError, createApiClient } from "./client";
import { roadmapSchema, type AuthTokens, type Roadmap } from "./api";
import type { z } from "zod";

const tokens: AuthTokens = { accessToken: "a1", refreshToken: "r1", expiresIn: 900 };
const fresh: AuthTokens = { accessToken: "a2", refreshToken: "r2", expiresIn: 900 };

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

type Call = { url: string; init: RequestInit | undefined };

const setup = (responses: Array<Response | Error>, withTokens: AuthTokens | null = tokens) => {
  const calls: Call[] = [];
  const queue = [...responses];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const next = queue.shift();
    if (!next) throw new Error("unexpected extra request");
    if (next instanceof Error) throw next;
    return next;
  });
  const onTokens = vi.fn();
  const api = createApiClient({
    baseUrl: "http://api.test/",
    fetch: fetchMock,
    getTokens: () => withTokens,
    onTokens,
  });
  const auth = (i: number) => (calls[i]?.init?.headers as Record<string, string>)["Authorization"];
  return { api, calls, onTokens, auth };
};

const progress = { lessonId: "l1", status: "completed", score: 90, updatedAt: "2026-01-01T00:00:00Z" };

describe("api client", () => {
  it("roadmapSchema infers exactly Roadmap (no cast needed in getRoadmap)", () => {
    expectTypeOf<z.infer<typeof roadmapSchema>>().toEqualTypeOf<Roadmap>();
  });

  it("getRoadmap builds the URL without auth", async () => {
    const { api, calls, auth } = setup([json({ track: "ielts", levels: [{ level: "A1", lessons: [{ id: "1", slug: "s", title: "T", order: 1 }] }] })]);
    const r = await api.getRoadmap("ielts");
    expect(r.levels[0]?.lessons[0]?.slug).toBe("s");
    expect(calls[0]?.url).toBe("http://api.test/roadmap?track=ielts");
    expect(calls[0]?.init?.method).toBe("GET");
    expect(auth(0)).toBeUndefined();
  });

  it("getLesson returns null on 404 and encodes the slug", async () => {
    const { api, calls } = setup([new Response("", { status: 404 })]);
    expect(await api.getLesson("a b")).toBeNull();
    expect(calls[0]?.url).toBe("http://api.test/lessons/a%20b");
  });

  it("getLesson throws ApiError on 500", async () => {
    const { api } = setup([new Response("", { status: 500 })]);
    await expect(api.getLesson("x")).rejects.toMatchObject({ status: 500 });
  });

  it("loginWithGoogle posts the idToken", async () => {
    const { api, calls } = setup([json(tokens)]);
    expect(await api.loginWithGoogle("g")).toEqual(tokens);
    expect(calls[0]?.url).toBe("http://api.test/auth/google");
    expect(calls[0]?.init?.method).toBe("POST");
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ idToken: "g" }));
  });

  it("refresh posts the refreshToken", async () => {
    const { api, calls } = setup([json(fresh)]);
    expect(await api.refresh("r1")).toEqual(fresh);
    expect(calls[0]?.url).toBe("http://api.test/auth/refresh");
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ refreshToken: "r1" }));
  });

  it("logout accepts 204", async () => {
    const { api, calls } = setup([new Response(null, { status: 204 })]);
    await expect(api.logout("r1")).resolves.toBeUndefined();
    expect(calls[0]?.url).toBe("http://api.test/auth/logout");
    expect(calls[0]?.init?.method).toBe("POST");
  });

  it("getMe sends the bearer token", async () => {
    const { api, calls, auth } = setup([json({ id: "u", email: "e@x.com", name: "N" })]);
    expect((await api.getMe()).email).toBe("e@x.com");
    expect(calls[0]?.url).toBe("http://api.test/me");
    expect(auth(0)).toBe("Bearer a1");
  });

  it("authenticated call without tokens throws 401 and does not fetch", async () => {
    const { api, calls } = setup([], null);
    await expect(api.getMe()).rejects.toMatchObject({ status: 401 });
    expect(calls).toHaveLength(0);
  });

  it("getProgress parses entries", async () => {
    const { api, calls } = setup([json([progress])]);
    // An API from before FEAT-014 omits the new fields: they default.
    expect(await api.getProgress()).toEqual([{ ...progress, highestDifficulty: null, levels: [] }]);
    expect(calls[0]?.url).toBe("http://api.test/me/progress");
  });

  it("getProgress keeps highestDifficulty and per-level states", async () => {
    const entry = {
      ...progress,
      highestDifficulty: "medium",
      levels: [{ difficulty: "easy", status: "passed", bestScore: 100 }, { difficulty: "medium", status: "attempted", bestScore: null }],
    };
    const { api } = setup([json([entry])]);
    expect(await api.getProgress()).toEqual([entry]);
  });

  it("getProgress rejects an unknown difficulty", async () => {
    const { api } = setup([json([{ ...progress, highestDifficulty: "expert" }])]);
    await expect(api.getProgress()).rejects.toBeInstanceOf(ApiError);
  });

  it("putProgress uses PUT with encoded id and body", async () => {
    const { api, calls } = setup([json(progress)]);
    const out = await api.putProgress("l/1", { status: "completed", score: 90 });
    expect(calls[0]?.url).toBe("http://api.test/me/progress/l%2F1");
    expect(calls[0]?.init?.method).toBe("PUT");
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ status: "completed", score: 90 }));
    expect(out.xpAwarded).toBe(0);
  });

  it("putProgress sends difficulty and levels and returns the XP granted by the call", async () => {
    const { api, calls } = setup([json({ ...progress, highestDifficulty: "hard", levels: [], xpAwarded: 30 })]);
    const update = {
      status: "completed" as const,
      difficulty: "hard" as const,
      levels: [{ difficulty: "hard" as const, status: "passed" as const, score: 100 }],
    };
    const out = await api.putProgress("l1", update);
    expect(calls[0]?.init?.body).toBe(JSON.stringify(update));
    expect(out).toMatchObject({ xpAwarded: 30, highestDifficulty: "hard" });
  });

  it("postAttempt returns the id; an old server sends only the id and XP defaults to 0", async () => {
    const { api, calls } = setup([json({ id: "att1" }, 201)]);
    const out = await api.postAttempt({ lessonId: "l1", answers: {}, score: 50 });
    expect(out).toEqual({ id: "att1", xpAwarded: 0, firstPass: false });
    expect(calls[0]?.url).toBe("http://api.test/me/attempts");
    expect(calls[0]?.init?.method).toBe("POST");
  });

  it("postAttempt sends difficulty, mode and passed and returns the XP receipt", async () => {
    const { api, calls } = setup([json({ id: "att2", xpAwarded: 20, firstPass: true, totalXp: 120 }, 201)]);
    const attempt = { lessonId: "l1", answers: {}, score: 100, difficulty: "medium" as const, mode: "full" as const, passed: true };
    const out = await api.postAttempt(attempt);
    expect(calls[0]?.init?.body).toBe(JSON.stringify(attempt));
    expect(out).toEqual({ id: "att2", xpAwarded: 20, firstPass: true, totalXp: 120 });
  });

  it("getXpConfig is public and parses the three values", async () => {
    const { api, calls, auth } = setup([json({ easy: 10, medium: 20, hard: 30 })]);
    expect(await api.getXpConfig()).toEqual({ easy: 10, medium: 20, hard: 30 });
    expect(calls[0]?.url).toBe("http://api.test/xp-config");
    expect(auth(0)).toBeUndefined();
  });

  it("getXpConfig rejects a malformed body", async () => {
    const { api } = setup([json({ easy: 10, medium: "x", hard: 30 })]);
    await expect(api.getXpConfig()).rejects.toBeInstanceOf(ApiError);
  });

  it("getAttempts puts only defined params in the query", async () => {
    const item = { id: "a", lessonId: "l1", score: 70, createdAt: "2026-01-01T00:00:00Z" };
    const { api, calls } = setup([json([item]), json([])]);
    expect(await api.getAttempts({ lessonId: "l1", limit: 5 })).toEqual([{ ...item, difficulty: null, xpAwarded: 0 }]);
    expect(calls[0]?.url).toBe("http://api.test/me/attempts?lessonId=l1&limit=5");
    await api.getAttempts();
    expect(calls[1]?.url).toBe("http://api.test/me/attempts");
  });

  it("getStats passes tzOffsetMinutes", async () => {
    const stats = { currentStreakDays: 1, longestStreakDays: 2, completedLessons: 3, attemptsCount: 4 };
    const { api, calls } = setup([json(stats)]);
    // An old server sends no XP: it stays absent (unknown), it is not turned into 0.
    expect(await api.getStats({ tzOffsetMinutes: 420 })).toEqual(stats);
    expect(calls[0]?.url).toBe("http://api.test/me/stats?tzOffsetMinutes=420");
  });

  it("getStats parses totalXp and xpByDifficulty (not capped at 1000)", async () => {
    const stats = {
      currentStreakDays: 1, longestStreakDays: 2, completedLessons: 3, attemptsCount: 4,
      totalXp: 2500, xpByDifficulty: { easy: 1000, medium: 1200, hard: 300 },
    };
    const { api } = setup([json(stats)]);
    expect(await api.getStats()).toEqual(stats);
  });

  it("on 401 refreshes once, stores tokens, and retries with the new token", async () => {
    const { api, calls, onTokens, auth } = setup([
      new Response("", { status: 401 }),
      json(fresh),
      json({ id: "u", email: "e", name: "n" }),
    ]);
    await api.getMe();
    expect(calls.map((c) => c.url)).toEqual(["http://api.test/me", "http://api.test/auth/refresh", "http://api.test/me"]);
    expect(calls[1]?.init?.body).toBe(JSON.stringify({ refreshToken: "r1" }));
    expect(onTokens).toHaveBeenCalledWith(fresh);
    expect(auth(2)).toBe("Bearer a2");
  });

  it("does not retry more than once when the retry is also 401", async () => {
    const { api, calls } = setup([new Response("", { status: 401 }), json(fresh), new Response("", { status: 401 })]);
    await expect(api.getMe()).rejects.toMatchObject({ status: 401 });
    expect(calls).toHaveLength(3);
  });

  it("failed refresh calls onTokens(null) and throws ApiError 401", async () => {
    const { api, onTokens } = setup([new Response("", { status: 401 }), new Response("", { status: 401 })]);
    const err = await api.getMe().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(401);
    expect(onTokens).toHaveBeenCalledWith(null);
  });

  it.each([400, 401, 403])("refresh answered %i signs out", async (status) => {
    const { api, onTokens } = setup([new Response("", { status: 401 }), new Response("", { status: status })]);
    await expect(api.getMe()).rejects.toMatchObject({ status: 401 });
    expect(onTokens).toHaveBeenCalledWith(null);
  });

  it("network failure during refresh keeps the session", async () => {
    const { api, onTokens } = setup([new Response("", { status: 401 }), new Error("offline")]);
    await expect(api.getMe()).rejects.toThrow("offline");
    expect(onTokens).not.toHaveBeenCalled();
  });

  it.each([500, 503, 429])("refresh answered %i keeps the session", async (status) => {
    const { api, onTokens } = setup([new Response("", { status: 401 }), new Response("", { status })]);
    await expect(api.getMe()).rejects.toMatchObject({ name: "ApiError", status });
    expect(onTokens).not.toHaveBeenCalled();
  });

  it("error messages never contain tokens", async () => {
    const { api } = setup([new Response("", { status: 401 }), new Response("", { status: 500 })]);
    const err = (await api.getMe().catch((e: unknown) => e)) as Error;
    for (const secret of ["a1", "r1", "a2", "r2"]) expect(err.message).not.toContain(secret);
    const { api: api2 } = setup([new Response("", { status: 401 }), new Response("", { status: 401 })]);
    const err2 = (await api2.getMe().catch((e: unknown) => e)) as Error;
    for (const secret of ["a1", "r1"]) expect(err2.message).not.toContain(secret);
  });

  it("does not refresh again when the stored access token already changed", async () => {
    let current: AuthTokens = tokens;
    const calls: Call[] = [];
    const bearerOf = (init?: RequestInit) => (init?.headers as Record<string, string>)["Authorization"];
    let releaseB: () => void = () => undefined;
    const bGate = new Promise<void>((r) => (releaseB = r));
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.endsWith("/auth/refresh")) {
        current = fresh;
        return json(fresh);
      }
      if (bearerOf(init) === "Bearer a1") {
        if (url.endsWith("/me/progress")) await bGate;
        return new Response("", { status: 401 });
      }
      return url.endsWith("/me") ? json({ id: "u", email: "e", name: "n" }) : json([]);
    });
    const api = createApiClient({ baseUrl: "http://api.test", fetch: fetchMock, getTokens: () => current });
    const b = api.getProgress(); // B sends with a1 and waits
    await api.getMe(); // A: 401 -> refresh -> a2 (stored)
    releaseB(); // B now gets 401 for the stale a1
    await b;
    expect(calls.filter((c) => c.url.endsWith("/auth/refresh"))).toHaveLength(1);
    expect(bearerOf(calls[calls.length - 1]?.init)).toBe("Bearer a2");
  });

  describe("single-flight refresh", () => {
    const build = (refreshResponse: () => Response) => {
      const calls: Call[] = [];
      const seen = new Set<string>();
      const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({ url, init });
        await Promise.resolve();
        if (url.endsWith("/auth/refresh")) {
          await new Promise((r) => setTimeout(r, 5));
          return refreshResponse();
        }
        const bearer = (init?.headers as Record<string, string>)["Authorization"];
        if (bearer === "Bearer a1") return new Response("", { status: 401 });
        const path = url.replace("http://api.test", "");
        seen.add(path);
        return json(path === "/me" ? { id: "u", email: "e", name: "n" } : []);
      });
      const onTokens = vi.fn();
      const api = createApiClient({ baseUrl: "http://api.test", fetch: fetchMock, getTokens: () => tokens, onTokens });
      const refreshCount = () => calls.filter((c) => c.url.endsWith("/auth/refresh")).length;
      return { api, calls, onTokens, refreshCount };
    };

    it("two parallel 401s trigger one refresh and both retry with the new token", async () => {
      const { api, calls, onTokens, refreshCount } = build(() => json(fresh));
      const [me, progressList] = await Promise.all([api.getMe(), api.getProgress()]);
      expect(me.email).toBe("e");
      expect(progressList).toEqual([]);
      expect(refreshCount()).toBe(1);
      expect(onTokens).toHaveBeenCalledTimes(1);
      expect(onTokens).toHaveBeenCalledWith(fresh);
      const retries = calls.filter((c) => !c.url.endsWith("/auth/refresh") && (c.init?.headers as Record<string, string>)["Authorization"] === "Bearer a2");
      expect(retries).toHaveLength(2);
    });

    it("releases after finishing so a later 401 refreshes again", async () => {
      const { api, refreshCount } = build(() => json(fresh));
      await api.getMe();
      await api.getMe();
      expect(refreshCount()).toBe(2);
    });

    it("failed refresh gives both requests ApiError 401 and calls onTokens(null) once", async () => {
      const { api, onTokens, refreshCount } = build(() => new Response("", { status: 401 }));
      const results = await Promise.allSettled([api.getMe(), api.getProgress()]);
      for (const r of results) {
        expect(r.status).toBe("rejected");
        const reason = (r as PromiseRejectedResult).reason as unknown;
        expect(reason).toBeInstanceOf(ApiError);
        expect((reason as ApiError).status).toBe(401);
      }
      expect(refreshCount()).toBe(1);
      expect(onTokens).toHaveBeenCalledTimes(1);
      expect(onTokens).toHaveBeenCalledWith(null);
    });
  });

  it("4xx and 5xx become ApiError with status", async () => {
    const { api } = setup([new Response("", { status: 400 }), new Response("", { status: 503 })]);
    await expect(api.getStats({ tzOffsetMinutes: 9999 })).rejects.toMatchObject({ status: 400 });
    await expect(api.getProgress()).rejects.toMatchObject({ status: 503 });
  });

  it("response with the wrong shape gives a clear error", async () => {
    const { api } = setup([json({ id: 1 }), new Response("not json", { status: 200 })]);
    await expect(api.getMe()).rejects.toThrow(/\/me returned an unexpected shape/);
    await expect(api.getMe()).rejects.toThrow(/non-JSON/);
  });
});

describe("memory round", () => {
  const round = { roundId: "r1", game: "memory", style: "hive", boards: [[{ cardId: "w:word", wordId: "w", side: "word", text: "house" }]] };
  const result = { roundId: "r1", completed: true, wordsDone: 4, wordsTotal: 34, xpEarned: 1, xpAwarded: 1, dailyXpToday: 1, dailyCap: 20 };

  it("starts and completes a Lật thẻ ván with the signed-in user", async () => {
    const { api, calls } = setup([json(round, 201), json(result, 201)]);
    expect(await api.startMemoryRound()).toEqual(round);
    expect(await api.completeRound("r1", { pairs: 4, moves: 6, durationMs: 9000, tzOffsetMinutes: 420 })).toEqual(result);
    expect(calls.map((c) => c.url)).toEqual(["http://api.test/games/rounds", "http://api.test/games/rounds/r1/complete"]);
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ game: "memory" }));
  });

  const searchRound = {
    roundId: "r1",
    game: "wordsearch",
    grid: {
      level: "mid", size: 9, cells: [["c", "a", "t"]], words: ["cat"],
      entries: [{ word: "cat", meaningVi: "con mèo", exampleEn: "A cat.", row: 0, col: 0 }],
    },
  };

  it("startWordSearchRound posts the level and topic with the token", async () => {
    const { api, calls, auth } = setup([json(searchRound, 201)]);
    expect(await api.startWordSearchRound({ level: "mid", topic: "animals" })).toEqual(searchRound);
    expect(calls[0]?.url).toBe("http://api.test/games/rounds");
    expect(calls[0]?.init?.method).toBe("POST");
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ game: "wordsearch", level: "mid", topic: "animals" }));
    expect(auth(0)).toBe("Bearer a1");
  });

  it("startWordSearchRound leaves out what was not chosen (null topic mixes all)", async () => {
    const { api, calls } = setup([json(searchRound, 201), json(searchRound, 201)]);
    await api.startWordSearchRound();
    await api.startWordSearchRound({ level: "easy", topic: null });
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ game: "wordsearch" }));
    expect(calls[1]?.init?.body).toBe(JSON.stringify({ game: "wordsearch", level: "easy" }));
  });

  it("startWordSearchRound keeps the 409 status of a topic with too few words", async () => {
    const { api } = setup([new Response("", { status: 409 })]);
    await expect(api.startWordSearchRound({ topic: "nothing" })).rejects.toMatchObject({ status: 409 });
  });

  it("getGameTopics returns the topic list and needs a login", async () => {
    const { api, calls, auth } = setup([json({ topics: [{ key: "food", count: 12 }] })]);
    expect(await api.getGameTopics()).toEqual([{ key: "food", count: 12 }]);
    expect(calls[0]?.url).toBe("http://api.test/games/topics");
    expect(auth(0)).toBe("Bearer a1");
    await expect(setup([], null).api.getGameTopics()).rejects.toMatchObject({ status: 401 });
  });
});

describe("Bắn chữ", () => {
  const result = { roundId: "r1", wordsCounted: 1, xpEarned: 1, xpAwarded: 1, xpMaxPerRound: 8, dailyXpToday: 1, dailyCap: 20 };
  const round = {
    roundId: "11111111-1111-4111-8111-111111111111",
    game: "banchu",
    words: Array.from({ length: 50 }, (_, i) => ({ id: `w${i}`, word: "house", meaningVi: `nghĩa ${i}` })),
  };

  it("asks whether the game is on without signing in", async () => {
    const { api, calls, auth } = setup([json({ enabled: true })], null);
    expect(await api.getBanChuConfig()).toEqual({ enabled: true });
    expect(calls[0]?.url).toBe("http://api.test/games/ban-chu/config");
    expect(auth(0)).toBeUndefined();
  });

  it("deals a ván and hands it in, signed in", async () => {
    const { api, calls, auth } = setup([json(round, 201), json(result, 201)]);
    expect((await api.startBanChuRound()).words).toHaveLength(50);
    expect(await api.completeBanChuRound("r1", { correctWordIds: ["w1"], seenWordIds: ["w1"], tzOffsetMinutes: 420 })).toEqual(result);
    expect(calls.map((c) => c.url)).toEqual(["http://api.test/games/ban-chu/rounds", "http://api.test/games/ban-chu/rounds/r1/complete"]);
    expect(auth(1)).toBe("Bearer a1");
  });
});

describe("ghép chữ client", () => {
  const puzzle = { wordId: "w", word: "cat", pos: "n", topic: "animals", exampleEn: "A cat.", maxHints: 1, meaningVi: "con mèo", length: 3, slots: ["c", null, null], tiles: ["a", "t", "z", "q"] };

  it("deals a ván of the chosen size and topic", async () => {
    const { api, calls } = setup([json({ roundId: "r", game: "ghepchu", hints: 5, puzzles: [puzzle] })]);
    await expect(api.startGhepChuRound({ size: 15, topic: "animals" })).resolves.toMatchObject({ hints: 5 });
    expect(JSON.parse(calls[0]!.init!.body as string)).toEqual({ game: "ghepchu", size: 15, topic: "animals" });
  });
  it("sends check, hint, reveal, progress and gift to their routes", async () => {
    const { api, calls } = setup([
      json({ correct: true, wrongCount: 0, canReveal: false, streak: 1, hints: 5, added: 0 }),
      json({ position: 1, letter: "a", hints: 4, used: 1, max: 1 }),
      json({ revealed: true }),
      json({ hints: 4, hintCap: 10, giftAvailable: true, topics: [] }),
      json({ hints: 7, added: 3 }),
    ]);
    await api.checkGhepChuWord("r 1", { index: 0, letters: ["a", "t"], attempt: 1 });
    await api.takeGhepChuHint("r 1", { index: 0, filled: [null, null], use: 1 });
    await api.revealGhepChuWord("r 1", 0);
    await api.getGhepChuProgress(420);
    await api.claimGhepChuGift(420);
    expect(calls.map((c) => c.url.replace("http://api.test", ""))).toEqual([
      "/games/rounds/r%201/check", "/games/rounds/r%201/hint", "/games/rounds/r%201/reveal", "/games/ghepchu/progress?tzOffsetMinutes=420", "/games/ghepchu/gift",
    ]);
  });
  it("keeps the error code of a refused request", async () => {
    const { api } = setup([json({ code: "NO_HINTS", message: "NO_HINTS" }, 409)]);
    await expect(api.takeGhepChuHint("r", { index: 0, filled: [], use: 1 })).rejects.toMatchObject({ status: 409, code: "NO_HINTS" });
  });
});
