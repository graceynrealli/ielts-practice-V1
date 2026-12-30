import type { HistoryItem } from "@ielts/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
import { buildSteps, initialStepState, stepReducer } from "../lib/lesson-steps";
import { XpChip } from "./header-stats";
import { LessonRow } from "./lesson-row";
import { LessonStepper } from "./lesson-stepper";
import { HistoryList } from "./me/history-list";
import { StatCards, XpByDifficulty } from "./me/stat-cards";
import { WeekDots } from "./week-dots";

const lesson = { id: "a", slug: "so-huu", title: "Tính từ sở hữu", order: 1 };

describe("LessonRow", () => {
  it("links the node to the lesson and says its state in words", () => {
    const html = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "done", offset: 0, score: 100 }));
    expect(html).toContain('href="/lessons/so-huu"');
    expect(html).toContain("lnode done");
    expect(html).toContain("Đã xong");
    expect(html).toContain("Cao nhất: 100%");
    expect(html).not.toContain("BẮT ĐẦU");
  });

  it("shows the bubble and the cheering mascot only for the current node", () => {
    const html = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "current", offset: 46, pointer: true }));
    expect(html).toContain("BẮT ĐẦU");
    expect(html).toContain("rất vui");
    expect(html).toContain("--dx:46px");
  });

  it("a todo node is grey and has no score", () => {
    const html = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "todo", offset: 0, score: 80 }));
    expect(html).toContain("lnode todo");
    expect(html).toContain("Chưa học");
    expect(html).not.toContain("Cao nhất");
  });

  it("has exactly one link per lesson, so a screen reader reads each lesson once and the name is tappable through it", () => {
    const html = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "current", offset: 0, pointer: true, score: 90 }));
    expect(html.match(/<a /g)).toHaveLength(1);
  });

  const entry = (status: "in_progress") => ({ lessonId: "a", status, score: null, updatedAt: "2026-01-01T00:00:00Z" }) as const;

  it("says the real progress: next lesson, learning lesson that is not next, and next that was started", () => {
    const next = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "current", offset: 0, pointer: true }));
    expect(next).toContain("Bài tiếp theo");
    const started = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "learning", offset: 0, entry: entry("in_progress") }));
    expect(started).toContain("lnode learning");
    expect(started).toContain("Đang học");
    expect(started).not.toContain("BẮT ĐẦU");
    const nextStarted = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "current", offset: 0, entry: entry("in_progress") }));
    expect(nextStarted).toContain("Đang học");
  });
});

describe("LessonStepper", () => {
  const steps = buildSteps(
    [
      { id: "seg-0", title: "Khái niệm", sections: [] },
      { id: "seg-1", title: "Cách dùng", sections: [] },
    ],
    true,
  );

  it("marks done, current and todo pills", () => {
    const state = stepReducer(initialStepState(steps.length), { type: "next" });
    const html = renderToStaticMarkup(createElement(LessonStepper, { steps, state, onSelect: () => undefined }));
    expect(html).toContain("seg done");
    expect(html).toContain("seg on");
    expect(html).toContain('aria-current="step"');
    expect(html).toContain("Bài tập");
    expect(html.match(/<button/g)).toHaveLength(3);
  });
});

describe("StatCards", () => {
  it("shows dashes for unknown numbers instead of inventing them", () => {
    const html = renderToStaticMarkup(createElement(StatCards, { streak: null, completed: null, total: null, attempts: null }));
    expect(html.match(/–/g)).toHaveLength(3);
    expect(html).not.toContain("XP");
    const withXp = renderToStaticMarkup(createElement(StatCards, { streak: null, completed: null, total: null, attempts: null, totalXp: null }));
    expect(withXp.match(/–/g)).toHaveLength(4);
    expect(withXp).toContain("điểm XP");
  });

  it("shows the real numbers", () => {
    const html = renderToStaticMarkup(createElement(StatCards, { streak: 4, completed: 2, total: 14, attempts: 9 }));
    expect(html).toContain("2/14");
    expect(html).toContain("ngày liên tiếp");
  });
});

describe("HistoryList", () => {
  const item = (id: string, score: number): HistoryItem => ({ id, title: "Bài 05", href: "/lessons/x", score, when: "hôm nay", difficulty: null, xpAwarded: 0 });

  it("labels 100% as Đạt and anything lower as Chưa đạt", () => {
    const html = renderToStaticMarkup(createElement(HistoryList, { items: [item("1", 100), item("2", 76)], startHref: null }));
    expect(html).toContain("ppill ok");
    expect(html).toContain("ppill no");
    expect(html).toContain("Chưa đạt");
  });
});

describe("WeekDots", () => {
  it("renders seven days and marks the active one", () => {
    const now = new Date("2026-12-09T03:00:00Z");
    const html = renderToStaticMarkup(createElement(WeekDots, { dates: ["2026-12-09T01:00:00Z"], now, tzOffsetMinutes: 420 }));
    expect(html.match(/<li/g)).toHaveLength(7);
    expect(html).toContain("T4 (hôm nay): có học");
  });
});

describe("XP in the UI (AC43, AC44, AC48)", () => {
  it("StatCards shows the real total, 0 included", () => {
    expect(renderToStaticMarkup(createElement(StatCards, { streak: 1, completed: 1, total: 2, attempts: 3, totalXp: 120 }))).toContain("120");
    expect(renderToStaticMarkup(createElement(StatCards, { streak: 1, completed: 1, total: 2, attempts: 3, totalXp: 0 }))).toContain(">0<");
  });

  it("XpByDifficulty adds the game XP, so the numbers add up to the total", () => {
    const split = { easy: 0, medium: 0, hard: 0 };
    const html = renderToStaticMarkup(createElement(XpByDifficulty, { xp: split, gameXp: 7 }));
    expect(html).toContain("Game");
    expect(html).toContain("7 XP");
    for (const gameXp of [0, null, undefined]) {
      expect(renderToStaticMarkup(createElement(XpByDifficulty, { xp: split, gameXp }))).toBe("");
      expect(renderToStaticMarkup(createElement(XpByDifficulty, { xp: { ...split, easy: 1 }, gameXp }))).not.toContain("Game");
    }
  });

  it("XpByDifficulty lists each level and hides when there is no XP or no split", () => {
    const html = renderToStaticMarkup(createElement(XpByDifficulty, { xp: { easy: 10, medium: 20, hard: 0 } }));
    expect(html).toContain("Cấp Dễ: 10 điểm XP");
    expect(html).toContain("Cấp Vừa: 20 điểm XP");
    expect(renderToStaticMarkup(createElement(XpByDifficulty, { xp: { easy: 0, medium: 0, hard: 0 } }))).toBe("");
    expect(renderToStaticMarkup(createElement(XpByDifficulty, { xp: null }))).toBe("");
  });

  it("HistoryList shows level and +XP for screen readers too, and nothing for 0 XP", () => {
    const item = (id: string, xp: number): HistoryItem => ({ id, title: "Bài 05", href: null, score: 100, when: "hôm nay", difficulty: "hard", xpAwarded: xp });
    const html = renderToStaticMarkup(createElement(HistoryList, { items: [item("a", 30), item("b", 0)], startHref: null }));
    expect(html).toContain("Cấp Khó");
    expect(html).toContain("+30 XP");
    expect(html).toContain("Nhận thêm 30 điểm XP");
    expect(html.match(/hist-xp/g)).toHaveLength(1);
  });

  it("XpChip: placeholder, 0 XP, labelled total, hidden when unknown", () => {
    expect(renderToStaticMarkup(createElement(XpChip, { ready: false, totalXp: null }))).toContain("xp-wait");
    const zero = renderToStaticMarkup(createElement(XpChip, { ready: true, totalXp: 0 }));
    expect(zero).toContain("0 XP");
    const chip = renderToStaticMarkup(createElement(XpChip, { ready: true, totalXp: 120 }));
    expect(chip).toContain('class="sr-only"');
    expect(chip).toContain("Tổng 120 điểm XP");
    expect(chip).not.toContain("aria-label");
    expect(chip).not.toContain("aria-hidden=\"true\">120");
    expect(renderToStaticMarkup(createElement(XpChip, { ready: true, totalXp: null }))).toBe("");
  });
});
