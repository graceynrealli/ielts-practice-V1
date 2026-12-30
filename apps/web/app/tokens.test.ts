import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { designTokens } from "@ielts/shared";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(import.meta.dirname, "globals.css"), "utf8");
const rootBlock = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";

const variable = (name: string): string | undefined => new RegExp(`--${name}:\\s*([^;]+);`).exec(rootBlock)?.[1]?.trim();

describe("globals.css mirrors designTokens", () => {
  const colors: Record<string, string> = {
    mint: "mint", mintDark: "mint-dark", sun: "sun", sunDark: "sun-dark", sky: "sky", skyDark: "sky-dark",
    red: "red", redDark: "red-dark", bg: "bg", card: "card", line: "line", ink: "ink",
    sunSoft: "sun-soft", redSoft: "red-soft", mintSoft: "mint-soft", skySoft: "sky-soft",
  };

  it.each(Object.entries(colors))("color %s is --%s", (token, name) => {
    expect(variable(name)).toBe(designTokens.color[token as keyof typeof designTokens.color]);
  });

  it("has every design token color", () => {
    expect(Object.keys(colors).sort()).toEqual(Object.keys(designTokens.color).sort());
  });

  it("matches edge, press, radius and tap size", () => {
    expect(variable("edge")).toBe(`${designTokens.edge}px`);
    expect(variable("press")).toBe(`${designTokens.press}px`);
    expect(variable("radius-md")).toBe(`${designTokens.radius.md}px`);
    expect(variable("radius-lg")).toBe(`${designTokens.radius.lg}px`);
    expect(variable("min-tap")).toBe(`${designTokens.minTap}px`);
  });

  it("uses the token font", () => {
    expect(css).toContain("var(--font-nunito)");
    expect(designTokens.font).toBe("Nunito");
  });
});

describe("globals.css keeps phones from scrolling sideways", () => {
  // Without it the screen-reader text inside the stepper escapes the scroller and widens the whole page.
  it("makes the lesson stepper the containing block of its hidden text", () => {
    expect(/^\.segs\s*\{[^}]*position:\s*relative/m.test(css)).toBe(true);
  });
});
