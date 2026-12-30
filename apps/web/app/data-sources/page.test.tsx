import { DATA_SOURCES } from "@ielts/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isPublicPath } from "../../lib/gate";
import DataSourcesPage from "./page";

describe("data sources page", () => {
  it("names every source with its licence and is open without signing in", () => {
    const html = renderToStaticMarkup(<DataSourcesPage />);
    for (const source of DATA_SOURCES) expect(html).toContain(source.name);
    expect(html).toContain("CC BY 2.0 FR");
    expect(html).toContain("creativecommons.org/licenses/by/2.0/fr");
    expect(html).toContain("Copyright (c) 2016 dohliam");
    expect(isPublicPath("/data-sources")).toBe(true);
  });
});
