"use client";

import { usePathname } from "next/navigation";
import { AdminLink } from "./admin/admin-link";

/** Pill navigation in the header. The lesson and pronunciation pages belong to "Lộ trình". */
export const MainNav = () => {
  const path = usePathname() ?? "";
  const onRoadmap = path === "/" || path.startsWith("/roadmap") || path.startsWith("/lessons") || path.startsWith("/phat-am");
  const onGames = path.startsWith("/games");
  const onMe = path.startsWith("/me");
  return (
    <nav className="site-nav" aria-label="Điều hướng chính">
      <a href="/roadmap" className={onRoadmap ? "pillnav on" : "pillnav"} aria-current={onRoadmap ? "page" : undefined}>
        Lộ trình
      </a>
      <a href="/games" className={onGames ? "pillnav on" : "pillnav"} aria-current={onGames ? "page" : undefined}>
        Game
      </a>
      <a href="/me" className={onMe ? "pillnav on" : "pillnav"} aria-current={onMe ? "page" : undefined}>
        Của tôi
      </a>
      <AdminLink active={path.startsWith("/admin")} />
    </nav>
  );
};
