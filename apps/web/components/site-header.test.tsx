import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SiteHeader } from "./site-header";

let path = "/roadmap";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
vi.mock("./main-nav", () => ({ MainNav: () => null }));
vi.mock("./header-stats", () => ({ HeaderStats: () => null }));
vi.mock("./auth-menu", () => ({ AuthMenu: () => null }));

const html = (at: string) => {
  path = at;
  return renderToStaticMarkup(createElement(SiteHeader));
};

describe("SiteHeader", () => {
  it("steps aside on the course screens of a phone only", () => {
    expect(html("/course/cefr-a1-basic")).toContain("site-header-focus");
    expect(html("/roadmap")).not.toContain("site-header-focus");
  });
});
