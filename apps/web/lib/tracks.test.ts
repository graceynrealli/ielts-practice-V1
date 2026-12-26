import type { ProgressEntry } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { DEFAULT_TRACK, nodeLabel, nodeState, parseTrack, pathOffset, progressByLesson, statusOf, TRACK_HINTS, TRACK_LABELS, TRACK_ORDER } from "./tracks";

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

describe("track tabs", () => {
  it("lists every track once, with the default track first", () => {
    expect(TRACK_ORDER[0]).toBe(DEFAULT_TRACK);
    expect([...TRACK_ORDER].sort()).toEqual(Object.keys(TRACK_LABELS).sort());
  });
  it("explains every track in a line, and says what CEFR is", () => {
    for (const track of TRACK_ORDER) expect(TRACK_HINTS[track].length).toBeGreaterThan(0);
    expect(TRACK_HINTS.cefr).toContain("A1");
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

describe("path nodes", () => {
  const entry = (status: ProgressEntry["status"]): ProgressEntry => ({ lessonId: "a", status, score: null, updatedAt: "2026-01-01T00:00:00Z" });

  it("completed is done even when it is the next lesson", () => {
    expect(nodeState(entry("completed"), true)).toBe("done");
  });

  it("the next lesson is current, everything else is todo", () => {
    expect(nodeState(undefined, true)).toBe("current");
    expect(nodeState(entry("in_progress"), true)).toBe("current");
    expect(nodeState(entry("in_progress"), false)).toBe("learning");
    expect(nodeState(undefined, false)).toBe("todo");
  });

  it("labels follow real progress", () => {
    expect(nodeLabel("done", entry("completed"))).toBe("Đã xong");
    expect(nodeLabel("learning", entry("in_progress"))).toBe("Đang học");
    expect(nodeLabel("current", entry("in_progress"))).toBe("Đang học");
    expect(nodeLabel("current", undefined)).toBe("Bài tiếp theo");
    expect(nodeLabel("todo", undefined)).toBe("Chưa học");
  });

  it("winds the path and repeats every six nodes", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(pathOffset)).toEqual([0, -46, 46, -30, 30, 0, 0, -46]);
  });
});
