import type { ContinueItem } from "@ielts/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContinueCard } from "./continue-card";

const path: ContinueItem = {
  kind: "path", track: "grammar", level: "A1", started: true, lastAt: 2,
  lesson: { id: "l4", slug: "danh-tu", title: "Bài 04: Danh từ", order: 4 },
};
const vocab: ContinueItem = {
  kind: "vocab", done: 1, total: 10, lastAt: 1,
  deck: { id: "a1", level: "A1", title: "Từ vựng A1", order: 1, lessonCount: 10, cardCount: 40, lessons: [] },
  lesson: { id: "a1-2", order: 2, title: "Gia đình", cardCount: 4 },
};
const render = (items: ContinueItem[]) => renderToStaticMarkup(<ContinueCard items={items} />);

describe("ContinueCard", () => {
  it("has one button for the latest item and a row for the other", () => {
    const html = render([path, vocab]);
    expect(html).toContain("Vừa học · Ngữ pháp A1");
    expect(html).toContain('href="/lessons/danh-tu"');
    expect(html).toContain("Cũng đang học · Từ vựng A1");
    expect(html).toContain("Bài 2 · xong 1/10 bài");
    expect(html).toContain('href="/course/lessons/a1-2"');
    expect(html.match(/btn-sun/g)).toHaveLength(1);
  });

  it("can put the vocabulary course first", () => {
    const html = render([vocab, path]);
    expect(html).toContain("Vừa học · Từ vựng A1");
    expect(html).toContain("Cũng đang học · Ngữ pháp A1");
  });

  it("has no second row with a single item", () => {
    expect(render([path])).not.toContain("Cũng đang học");
  });

  it("says start for a learner with nothing studied", () => {
    const html = render([{ ...path, started: false, lastAt: 0 }]);
    expect(html).toContain("Bắt đầu học");
    expect(html).not.toContain("Vừa học");
  });

  it("says when everything is finished", () => {
    expect(render([])).toContain("Bạn đã học hết");
  });
});
