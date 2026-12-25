import type { Roadmap } from "@ielts/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const progress = vi.hoisted(() => ({ ready: false }));
vi.mock("./progress-provider", () => ({ useProgress: () => ({ ready: progress.ready, byLesson: new Map() }) }));
import { ContinueButton } from "./continue-button";

const roadmap: Roadmap = {
  track: "grammar",
  levels: [{ level: "A1", lessons: [{ id: "a", slug: "so-huu", title: "Tính từ sở hữu", order: 1 }] }],
};

describe("ContinueButton while progress loads", () => {
  it("holds the place of the card, hidden from screen readers, so the page does not jump", () => {
    progress.ready = false;
    const html = renderToStaticMarkup(createElement(ContinueButton, { roadmap }));
    expect(html).toContain('class="continue-wait"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("Học tiếp");
  });

  it("shows the real card once progress is known", () => {
    progress.ready = true;
    const html = renderToStaticMarkup(createElement(ContinueButton, { roadmap }));
    expect(html).not.toContain("continue-wait");
    expect(html).toContain("/lessons/so-huu");
  });
});
