import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GamesHub from "./page";

describe("games hub", () => {
  it("has every game in the server-rendered HTML", () => {
    const html = renderToStaticMarkup(createElement(GamesHub));
    for (const slug of ["memory", "ghepchu", "wordsearch", "ban-chu"]) expect(html).toContain(`href="/games/${slug}"`);
  });
});
