import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MenuGroup, MenuRow } from "./menu";
import { StatTiles } from "./stat-tiles";

describe("MenuRow", () => {
  it("is a link with its label and value", () => {
    const html = renderToStaticMarkup(
      <MenuGroup title="Học tập"><MenuRow href="/me/history" icon={<svg />} label="Lịch sử làm bài" value="12 lần" /></MenuGroup>,
    );
    expect(html).toContain("Học tập");
    expect(html).toContain('href="/me/history"');
    expect(html).toContain("12 lần");
  });
});

describe("StatTiles", () => {
  it("shows XP, streak and finished lessons", () => {
    const html = renderToStaticMarkup(<StatTiles totalXp={120} streak={3} completed={3} total={40} />);
    expect(html).toContain("120 XP");
    expect(html).toContain("3 ngày");
    expect(html).toContain("3/40");
  });

  it("shows a real zero", () => {
    expect(renderToStaticMarkup(<StatTiles totalXp={0} streak={0} completed={0} total={2} />)).toContain("0 XP");
  });

  it("shows a dash while a number is unknown", () => {
    const html = renderToStaticMarkup(<StatTiles totalXp={null} streak={null} completed={null} total={null} />);
    expect(html.match(/–/g)).toHaveLength(3);
  });
});
