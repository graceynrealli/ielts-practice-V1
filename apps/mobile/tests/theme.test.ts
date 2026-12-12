import { designTokens } from "@ielts/shared";
import { EDGE, MIN_TAP, game } from "../components/theme";

describe("game theme", () => {
  it("takes every shared colour from designTokens", () => {
    const t = designTokens.color;
    const shared = ["mint", "mintDark", "mintSoft", "sun", "sunDark", "sunSoft", "sky", "skyDark", "skySoft", "red", "redDark", "redSoft", "bg", "card", "ink", "line"] as const;
    for (const key of shared) expect(game[key]).toBe(t[key]);
    expect(EDGE).toBe(designTokens.edge);
    expect(MIN_TAP).toBe(designTokens.minTap);
  });
});
