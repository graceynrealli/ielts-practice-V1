import type { ComponentProps, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import GamesHub from "../app/games/page";
import { AdminLink } from "./admin/admin-link";
import { MainNav } from "./main-nav";
import { SettingsView } from "./settings-view";
import { SiteHeader } from "./site-header";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
// Marks the links that navigate on the client, so they can be told apart from plain <a> (full page load).
vi.mock("next/link", () => ({
  default: ({ children, ...props }: ComponentProps<"a">) => (
    <a data-client="" {...props}>
      {children}
    </a>
  ),
}));
vi.mock("../lib/use-is-admin", () => ({ useIsAdmin: () => true }));
vi.mock("./header-stats", () => ({ HeaderStats: () => null }));
vi.mock("./auth-menu", () => ({ AuthMenu: () => null }));

const links = (at: string, node: ReactNode) => {
  path = at;
  return [...renderToStaticMarkup(node).matchAll(/<a [^>]*>/g)].map(([tag]) => ({
    href: /href="([^"]*)"/.exec(tag)?.[1],
    client: tag.includes("data-client"),
  }));
};

describe("navigation keeps the page loaded, so shared answers (session, admin, stats) survive", () => {
  it.each([
    ["the main menu", <MainNav key="nav" />, ["/", "/roadmap", "/games", "/me", "/admin"]],
    ["the header", <SiteHeader key="header" />, ["/", "/", "/roadmap", "/games", "/me", "/admin", "/settings"]],
    ["the admin link", <AdminLink key="admin" />, ["/admin"]],
    ["the games hub", <GamesHub key="games" />, ["/games/memory", "/games/ghepchu", "/games/wordsearch", "/games/ban-chu"]],
    ["the settings page", <SettingsView key="settings" />, ["/privacy", "/data-sources"]],
  ])("%s", (_, node, hrefs) => {
    expect(links("/roadmap", node)).toEqual(hrefs.map((href) => ({ href, client: true })));
  });

  // The admin editors warn about unsaved work on beforeunload, which only a full page load fires.
  it.each(["/admin", "/admin/lessons/1"])("loads the whole page when leaving %s", (at) => {
    expect(links(at, <SiteHeader />).map((l) => l.client)).not.toContain(true);
  });
});
