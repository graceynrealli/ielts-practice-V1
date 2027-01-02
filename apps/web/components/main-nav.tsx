"use client";

import { usePathname } from "next/navigation";
import { AdminLink } from "./admin/admin-link";
import { AppLink } from "./app-link";
import { GamepadIcon, HomeIcon, PathIcon, PersonIcon } from "./icons";

const under = (path: string, root: string): boolean => path === root || path.startsWith(`${root}/`);

/** The lesson and pronunciation pages belong to "Lộ trình". */
const ITEMS = [
  { href: "/", label: "Trang chủ", Icon: HomeIcon, owns: (path: string) => path === "/" },
  { href: "/roadmap", label: "Lộ trình", Icon: PathIcon, owns: (path: string) => ["/roadmap", "/lessons", "/phat-am"].some((r) => under(path, r)) },
  { href: "/games", label: "Game", Icon: GamepadIcon, owns: (path: string) => under(path, "/games") },
  { href: "/me", label: "Của tôi", Icon: PersonIcon, owns: (path: string) => under(path, "/me") },
] as const;

/** Where a phone shows the menu at the bottom. Lessons and game boards have their own buttons there. */
export const isDockPath = (path: string): boolean => ["/", "/roadmap", "/games", "/settings", "/phat-am"].includes(path) || under(path, "/me");

/** The main menu: pills in the header from 640px, a floating bar at the bottom of a phone. */
export const MainNav = () => {
  const path = usePathname() ?? "";
  return (
    <nav className={isDockPath(path) ? "site-nav site-nav-dock" : "site-nav"} aria-label="Điều hướng chính">
      {ITEMS.map(({ href, label, Icon, owns }) => {
        const on = owns(path);
        return (
          <AppLink key={href} href={href} className={on ? "pillnav on" : "pillnav"} aria-current={on ? "page" : undefined}>
            <Icon />
            <span>{label}</span>
          </AppLink>
        );
      })}
      <AdminLink active={path.startsWith("/admin")} />
    </nav>
  );
};
