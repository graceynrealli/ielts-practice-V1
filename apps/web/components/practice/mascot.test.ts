import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Mascot, MOOD_LABEL, type MascotMood } from "./mascot";

describe("Mascot", () => {
  it.each(Object.keys(MOOD_LABEL) as MascotMood[])("labels the %s mood", (mood) => {
    const html = renderToStaticMarkup(createElement(Mascot, { mood }));
    expect(html).toContain(`aria-label="Nhân vật Mầm, vẻ mặt ${MOOD_LABEL[mood]}"`);
  });

  it("shows a sweat drop for worry only and a frown for sad only", () => {
    const drop = "M128 52C128 52";
    const frown = "M74 85Q80 81 86 85";
    const html = (mood: MascotMood) => renderToStaticMarkup(createElement(Mascot, { mood }));
    expect(html("worry")).toContain(drop);
    expect(html("sad")).not.toContain(drop);
    expect(html("sad")).toContain(frown);
    expect(html("happy")).not.toContain(frown);
  });
});
