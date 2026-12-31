"use client";

import { usePathname } from "next/navigation";
import { isPublicPath } from "../lib/gate";
import { AppLink } from "./app-link";
import { AuthMenu } from "./auth-menu";
import { GearIcon, LeafIcon } from "./icons";
import { HeaderStats } from "./header-stats";
import { MainNav } from "./main-nav";

/**
 * Full header for signed-in pages; only the logo on the public pages (welcome, privacy).
 * On a phone the course screens hide it: they have their own top bar (FEAT-035).
 */
export const SiteHeader = () => {
  const path = usePathname() ?? "";
  const minimal = isPublicPath(path);
  return (
    <header className={path.startsWith("/course/") ? "site-header site-header-focus" : "site-header"}>
      <div className="site-header-in">
        <AppLink href="/" className="site-title">
          <span className="brand-tile" aria-hidden="true"><LeafIcon /></span>
          <span>IELTS Practice</span>
        </AppLink>
        {minimal ? null : (
          <>
            <MainNav />
            <div className="header-right">
              <HeaderStats />
              <AppLink href="/settings" className="icon-link" aria-label="Cài đặt" aria-current={path.startsWith("/settings") ? "page" : undefined}>
                <GearIcon />
              </AppLink>
              <AuthMenu />
            </div>
          </>
        )}
      </div>
    </header>
  );
};
