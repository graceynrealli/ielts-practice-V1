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

describe("RoadmapView empty track", () => {
  const empty = (track: "ielts" | "grammar") => renderToStaticMarkup(createElement(RoadmapView, { roadmap: { track, levels: [] }, track }));

  it("sends people from an empty track to the default one", () => {
    const html = empty("ielts");
    expect(html).toContain("đang được soạn");
    expect(html).toContain('href="/roadmap?track=grammar"');
  });

  it("offers no button when the default track itself is empty", () => {
    const html = empty("grammar");
    expect(html).toContain("đang được soạn");
    expect(html).not.toContain("Học lộ trình");
  });
});

describe("RoadmapView pronunciation card", () => {
  it("uses the shared SVG icon, not an emoji", () => {
    const html = renderToStaticMarkup(createElement(RoadmapView, { roadmap, track: "grammar" }));
    const card = html.slice(html.indexOf('href="/phat-am"'), html.indexOf("</a>", html.indexOf('href="/phat-am"')));
    expect(card).toContain("<svg");
    expect(card).not.toContain("🔊");
    expect(card).toContain("Phát âm");
  });
});

describe("RoadmapView with vocabulary decks", () => {
  const decks = [{ id: "cefr-a1-basic", level: "A1" as const, title: "Từ vựng cơ bản A1", order: 1, lessonCount: 92, cardCount: 1092 }];

  it("shows the course home, with the pronunciation card after the levels", () => {
    const html = renderToStaticMarkup(createElement(RoadmapView, { roadmap: { track: "cefr", levels: [] }, track: "cefr", decks }));
    expect(html).toContain('href="/course/cefr-a1-basic"');
    expect(html.indexOf('href="/phat-am"')).toBeGreaterThan(html.indexOf("Từ vựng cơ bản B2"));
  });
});
