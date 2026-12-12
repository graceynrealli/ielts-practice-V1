import type { AttemptSummary, Roadmap } from "./api";
import { describe, expect, it } from "vitest";
import { buildHistory, chooseSource, formatWhen, guestAttemptsToSummaries, levelProgressLabel, streakLabel } from "./me-data";

const now = new Date("2026-12-12T10:00:00Z"); // 17:00 in Vietnam

describe("formatWhen", () => {
  it("says yesterday in Vietnam time", () => {
    expect(formatWhen("2026-12-11T13:15:00Z", now)).toBe("hôm qua, 20:15");
  });
  it("says today", () => {
    expect(formatWhen("2026-12-12T01:05:00Z", now)).toBe("hôm nay, 08:05");
  });
  it("uses the Vietnam day, not the UTC day, at midnight", () => {
    // 23:59 UTC on 11th is 06:59 on the 12th in Vietnam: today.
    expect(formatWhen("2026-12-11T23:59:00Z", now)).toBe("hôm nay, 06:59");
    // 16:59 UTC on 11th is 23:59 on the 11th in Vietnam: yesterday.
    expect(formatWhen("2026-12-11T16:59:00Z", now)).toBe("hôm qua, 23:59");
    // 17:00 UTC on 11th is exactly 00:00 on the 12th in Vietnam: today.
    expect(formatWhen("2026-12-11T17:00:00Z", now)).toBe("hôm nay, 00:00");
  });
  it("shows the date for older attempts", () => {
    expect(formatWhen("2026-12-03T13:15:00Z", now)).toBe("03/12, 20:15");
  });
  it("returns empty for invalid input", () => {
    expect(formatWhen("nope", now)).toBe("");
  });
});

describe("chooseSource", () => {
  it("picks the account when signed in, the device otherwise", () => {
    expect(chooseSource(true)).toBe("server");
    expect(chooseSource(false)).toBe("local");
  });
});

const roadmap: Roadmap = {
  track: "grammar",
  levels: [{ level: "A1", lessons: [{ id: "l1", slug: "to-be", title: "To be", order: 1 }] }],
};

describe("buildHistory", () => {
  const mk = (i: number, lessonId = "l1"): AttemptSummary => ({
    id: `a${i}`,
    lessonId,
    score: i,
    createdAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
    difficulty: null,
    xpAwarded: 0,
  });
  it("sorts newest first and caps at 20", () => {
    const items = buildHistory(Array.from({ length: 30 }, (_, i) => mk(i)), roadmap, now);
    expect(items).toHaveLength(20);
    expect(items[0]?.id).toBe("a29");
  });
  it("links known lessons and leaves unknown ones without a link", () => {
    const [known, unknown] = buildHistory([mk(2), mk(1, "gone")], roadmap, now);
    expect(known).toMatchObject({ title: "To be", href: "/lessons/to-be", score: 2 });
    expect(unknown).toMatchObject({ title: "Bài đã làm", href: null });
  });
});

describe("guest attempts and labels", () => {
  it("maps guest attempts to summaries", () => {
    expect(
      guestAttemptsToSummaries([{ clientAttemptId: "c1", lessonId: "l1", score: 80, answers: {}, createdAt: "2026-12-01T00:00:00Z" }]),
    ).toEqual([
      { id: "c1", lessonId: "l1", score: 80, createdAt: "2026-12-01T00:00:00Z", difficulty: null, xpAwarded: 0 },
    ]);
  });
  it("carries difficulty and xpAwarded of a guest attempt", () => {
    const [s] = guestAttemptsToSummaries([
      { clientAttemptId: "c2", lessonId: "l1", score: 100, answers: {}, createdAt: "2026-12-01T00:00:00Z", difficulty: "hard", xpAwarded: 30 },
    ]);
    expect(s).toMatchObject({ difficulty: "hard", xpAwarded: 30 });
  });
  it("history rows carry difficulty and xp", () => {
    const [row] = buildHistory(
      [{ id: "a", lessonId: "l1", score: 100, createdAt: "2026-12-01T00:00:00Z", difficulty: "medium", xpAwarded: 20 }],
      roadmap,
      now,
    );
    expect(row).toMatchObject({ difficulty: "medium", xpAwarded: 20 });
  });
  it("labels empty levels as being written", () => {
    expect(levelProgressLabel(0, 0)).toBe("Đang soạn");
    expect(levelProgressLabel(2, 5)).toBe("2/5");
  });
});

describe("streakLabel", () => {
  it("hides when there is no streak", () => {
    expect(streakLabel(0)).toBeNull();
    expect(streakLabel(3)).toBe("3 ngày liên tiếp");
  });
});
