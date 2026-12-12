import { GUEST_KEY } from "../lib/local-store";
import { bestScoreLabel, loadAttempts, loadProgress, loadStreakDays, slugFromHref, statusOf, type MeApi } from "../lib/me-data";
import { memoryStore } from "./helpers";

const fakeApi = (over: Partial<MeApi> = {}): MeApi => ({
  getProgress: jest.fn().mockResolvedValue([{ lessonId: "s", status: "completed", score: 90, updatedAt: "2026-12-01T00:00:00Z" }]),
  getAttempts: jest.fn().mockResolvedValue([{ id: "a1", lessonId: "s", score: 80, createdAt: "2026-12-01T00:00:00Z" }]),
  getStats: jest.fn().mockResolvedValue({ currentStreakDays: 4, longestStreakDays: 6 }),
  ...over,
} as MeApi);

const guest = (attemptDates: string[]) =>
  memoryStore({
    [GUEST_KEY]: JSON.stringify({
      progress: [{ lessonId: "g", status: "in_progress", score: null, updatedAt: "2026-12-12T01:00:00Z" }],
      attempts: attemptDates.map((createdAt, i) => ({ clientAttemptId: `c${i}`, lessonId: "g", score: 70, answers: {}, createdAt })),
    }),
  });

describe("me data sources", () => {
  it("signed in: reads the API (attempts limited to 20, stats with the Vietnam offset)", async () => {
    const api = fakeApi();
    const store = memoryStore();
    expect(await loadProgress("server", store, api)).toHaveLength(1);
    expect(await loadAttempts("server", store, api)).toHaveLength(1);
    expect(api.getAttempts).toHaveBeenCalledWith({ limit: 20 });
    expect(await loadStreakDays("server", store, api, new Date())).toBe(4);
    expect(api.getStats).toHaveBeenCalledWith({ tzOffsetMinutes: 420 });
  });

  it("guest: reads local data and never calls the API", async () => {
    const api = fakeApi();
    const store = guest(["2026-12-11T10:00:00Z", "2026-12-12T01:00:00Z"]);
    expect((await loadProgress("local", store, api))[0]?.lessonId).toBe("g");
    expect((await loadAttempts("local", store, api)).map((a) => a.id)).toEqual(["c0", "c1"]);
    expect(await loadStreakDays("local", store, api, new Date("2026-12-12T10:00:00Z"))).toBe(2);
    expect(api.getProgress).not.toHaveBeenCalled();
    expect(api.getAttempts).not.toHaveBeenCalled();
    expect(api.getStats).not.toHaveBeenCalled();
  });

  it("guest without data: empty lists and no streak", async () => {
    const store = memoryStore();
    expect(await loadAttempts("local", store, fakeApi())).toEqual([]);
    expect(await loadStreakDays("local", store, fakeApi(), new Date())).toBe(0);
  });

  it("propagates API errors so the block can show a retry", async () => {
    const api = fakeApi({ getProgress: jest.fn().mockRejectedValue(new Error("down")) });
    await expect(loadProgress("server", memoryStore(), api)).rejects.toThrow("down");
  });
});

describe("labels", () => {
  it("status and best score", () => {
    expect(statusOf(undefined)).toBe("not_started");
    expect(bestScoreLabel({ lessonId: "a", status: "completed", score: 85, updatedAt: "" })).toBe("Cao nhất: 85%");
    expect(bestScoreLabel({ lessonId: "a", status: "completed", score: null, updatedAt: "" })).toBeNull();
    expect(bestScoreLabel({ lessonId: "a", status: "in_progress", score: 50, updatedAt: "" })).toBeNull();
  });
  it("slugFromHref", () => expect(slugFromHref("/lessons/present-simple")).toBe("present-simple"));
});
