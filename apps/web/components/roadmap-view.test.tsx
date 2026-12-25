import type { Roadmap } from "@ielts/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./progress-provider", () => ({ useProgress: () => ({ ready: true, byLesson: new Map() }) }));
vi.mock("../lib/use-activity", () => ({
  useActivity: () => ({ ready: true, signedIn: false, streak: null, attemptsCount: null, attemptDates: null, totalXp: null, xpByDifficulty: null }),
}));
import { RoadmapView } from "./roadmap-view";

const roadmap: Roadmap = {
  track: "grammar",
  levels: [{ level: "A1", lessons: [{ id: "a", slug: "so-huu", title: "Tính từ sở hữu", order: 1 }] }],
};

describe("RoadmapView order on small screens", () => {
  it("puts the Học tiếp button before the pronunciation card", () => {
    const html = renderToStaticMarkup(createElement(RoadmapView, { roadmap, track: "grammar" }));
    const mobileContinue = html.indexOf('class="only-mobile"');
    const pronunciation = html.indexOf('href="/phat-am"');
    expect(mobileContinue).toBeGreaterThan(-1);
    expect(pronunciation).toBeGreaterThan(mobileContinue);
  });
});

describe("RoadmapView tabs", () => {
  it("explains the current track under the tabs", () => {
    const html = renderToStaticMarkup(createElement(RoadmapView, { roadmap: { ...roadmap, track: "cefr" }, track: "cefr" }));
    expect(html).toContain("thang trình độ quốc tế");
    expect(html.indexOf("Ngữ pháp")).toBeLessThan(html.indexOf("IELTS"));
  });
});
