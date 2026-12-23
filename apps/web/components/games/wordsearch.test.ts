import type { RoundCreated, RoundResult } from "@ielts/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WordSearchGame } from "./wordsearch-game";
import { WordSearchChooser, WordSearchResult } from "./wordsearch-screens";

const entry = { word: "cat", meaningVi: "con mèo", exampleEn: "A cat.", row: 0, col: 0 };
const round: RoundCreated = {
  roundId: "r",
  game: "wordsearch",
  grid: { level: "hard", size: 3, cells: [["c", "a", "t"], ["x", "x", "x"], ["x", "x", "x"]], words: ["cat"], entries: [entry] },
};

describe("Tìm từ screens", () => {
  it("offers the three levels and only topics with enough words", () => {
    const html = renderToStaticMarkup(createElement(WordSearchChooser, {
      level: "easy", topic: null, topics: [{ key: "food", count: 12 }, { key: "colors", count: 2 }], notice: null,
      onLevel: () => undefined, onTopic: () => undefined, onStart: () => undefined,
    }));
    expect(html).toContain("Dễ · 5 từ");
    expect(html).toContain("Khó · 8 từ");
    expect(html).toContain("Đồ ăn");
    expect(html).toContain("14 từ");
    expect(html).not.toContain("Màu sắc");
  });

  it("shows the meaning and only the number of letters on the hard level", () => {
    const html = renderToStaticMarkup(createElement(WordSearchGame, { round, finish: async () => undefined, onExit: () => undefined }));
    expect(html).toContain("con mèo");
    expect(html).toContain("_ _ _");
    expect(html).not.toContain(">cat<");
    expect(html.match(/role="gridcell"/g)).toHaveLength(9);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
  });

  it("shows stars, time, the review list and today's XP", () => {
    const result: RoundResult = { roundId: "r", completed: true, wordsDone: 1, wordsTotal: 1, xpEarned: 1, xpAwarded: 1, dailyXpToday: 6, dailyCap: 20 };
    const html = renderToStaticMarkup(createElement(WordSearchResult, {
      level: "easy", entries: [entry], helped: ["cat"], seconds: 65, result, onAgain: () => undefined, onExit: () => undefined,
    }));
    expect(html).toContain("2 sao");
    expect(html).toContain("1:05");
    expect(html).toContain("A cat.");
    expect(html).toContain("đã dùng gợi ý");
    expect(html).toContain("+1 XP (6/20 hôm nay)");
  });
});
