import { ApiError } from "@ielts/shared";
import { loadCourseProgress, saveCourseCards, saveCourseQuiz, type CourseDeps } from "../lib/course-progress";

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: async (key: string) => data.get(key) ?? null,
    setItem: async (key: string, value: string) => void data.set(key, value),
    removeItem: async (key: string) => void data.delete(key),
  };
};
const api = {
  getCourseProgress: jest.fn(async () => []),
  completeCourseCards: jest.fn(async () => ({ xpAwarded: 10, totalXp: 10 })),
  submitCourseQuiz: jest.fn(async () => {
    throw new Error("offline");
  }),
};
const submit = { version: 1, difficulty: "easy" as const, seed: 1, answers: [] };

describe("course progress", () => {
  it("keeps a guest's passes on the device without calling the API", async () => {
    const deps: CourseDeps = { signedIn: false, store: memory(), api };
    expect(await saveCourseCards(deps, "a-1", 1)).toEqual({ status: "guest" });
    await saveCourseQuiz(deps, "a-1", submit, false);
    await saveCourseQuiz(deps, "a-1", submit, true);
    await saveCourseQuiz(deps, "a-1", submit, true);
    expect(await loadCourseProgress(deps)).toEqual([{ lessonId: "a-1", cardsDone: true, passed: ["easy"] }]);
    expect(api.completeCourseCards).not.toHaveBeenCalled();
  });

  it("reports the XP of an account and a failed save", async () => {
    const deps: CourseDeps = { signedIn: true, store: memory(), api };
    expect(await saveCourseCards(deps, "a-1", 1)).toEqual({ status: "saved", xp: 10 });
    expect(await saveCourseQuiz(deps, "a-1", submit, true)).toEqual({ status: "failed" });
    api.submitCourseQuiz.mockRejectedValueOnce(new ApiError(409, "changed"));
    expect(await saveCourseQuiz(deps, "a-1", submit, true)).toEqual({ status: "stale" });
  });
});
