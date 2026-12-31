import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MainNav, isDockPath } from "./main-nav";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
vi.mock("./admin/admin-link", () => ({ AdminLink: () => null }));

const html = (at: string) => {
  path = at;
  return renderToStaticMarkup(<MainNav />);
};
const links = (markup: string) => [...markup.matchAll(/<a [^>]*>.*?<\/a>/g)].map(([a]) => a);
const text = (a: string) => a.replace(/<[^>]+>/g, "");

describe("isDockPath", () => {
  it.each(["/", "/roadmap", "/games", "/me", "/me/xp"])("docks on %s", (p) => expect(isDockPath(p)).toBe(true));
  it.each(["/lessons/a1", "/lessons/a1/practice", "/games/memory", "/course/x", "/phat-am", "/settings", "/admin"])(
    "does not dock on %s", (p) => expect(isDockPath(p)).toBe(false));
});

describe("MainNav", () => {
  it("lists the four items in order", () => expect(links(html("/")).map(text)).toEqual(["Trang chủ", "Lộ trình", "Game", "Của tôi"]));
  it.each([["/", "Trang chủ"], ["/roadmap", "Lộ trình"], ["/lessons/a1", "Lộ trình"], ["/games/memory", "Game"], ["/me/xp", "Của tôi"]])(
    "marks %s", (p, label) => expect(links(html(p)).filter((a) => a.includes('aria-current="page"')).map(text)).toEqual([label]));
  it("docks on the main pages only", () => {
    expect(html("/")).toContain("site-nav-dock");
    expect(html("/games/memory")).not.toContain("site-nav-dock");
  });
});
