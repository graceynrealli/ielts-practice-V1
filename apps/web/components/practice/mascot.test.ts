import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Mascot, MOOD_LABEL, type MascotMood } from "./mascot";

describe("Mascot", () => {
  it.each(Object.keys(MOOD_LABEL) as MascotMood[])("labels the %s mood", (mood) => {
    const html = renderToStaticMarkup(createElement(Mascot, { mood }));
    expect(html).toContain(`aria-label="Nhân vật Mầm, vẻ mặt ${MOOD_LABEL[mood]}"`);
  });

  it("slopes the brows up toward the centre for sad and worry only", () => {
    const brow = "M30 44l10-4M70 44l-10-4";
    expect(renderToStaticMarkup(createElement(Mascot, { mood: "sad" }))).toContain(brow);
    expect(renderToStaticMarkup(createElement(Mascot, { mood: "worry" }))).toContain(brow);
    expect(renderToStaticMarkup(createElement(Mascot, { mood: "happy" }))).not.toContain(brow);
  });
});
