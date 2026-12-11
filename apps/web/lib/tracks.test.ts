import { describe, expect, it } from "vitest";
import { parseTrack, progressByLesson, statusOf } from "./tracks";

describe("parseTrack", () => {
  it("accepts known tracks", () => {
    expect(parseTrack("ielts")).toBe("ielts");
    expect(parseTrack(["cefr", "ielts"])).toBe("cefr");
  });
  it("falls back to grammar", () => {
    expect(parseTrack(undefined)).toBe("grammar");
    expect(parseTrack("toeic")).toBe("grammar");
  });
});

describe("progress helpers", () => {
  const entry = { lessonId: "a1-05-so-huu", status: "completed", score: 40, updatedAt: "2026-12-11T00:00:00Z" } as const;
  it("indexes progress by lesson id", () => {
    expect(progressByLesson([entry]).get("a1-05-so-huu")?.score).toBe(40);
  });
  it("reports not_started when there is no entry", () => {
    expect(statusOf(undefined)).toBe("not_started");
    expect(statusOf(entry)).toBe("completed");
  });
});
