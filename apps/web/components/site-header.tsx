"use client";

import { usePathname } from "next/navigation";
import { isPublicPath } from "../lib/gate";
import { AuthMenu } from "./auth-menu";
import { GearIcon } from "./icons";
import { HeaderStats } from "./header-stats";
import { MainNav } from "./main-nav";
import { Mascot } from "./practice/mascot";

/** Full header for signed-in pages; only the logo on the public pages (welcome, privacy). */
export const SiteHeader = () => {
  const path = usePathname() ?? "";
  const minimal = isPublicPath(path);
  return (
    <header className="site-header">
      <div className="site-header-in">
        <a href="/" className="site-title">
          <Mascot mood="happy" size={34} />
          <span>IELTS Practice</span>
        </a>
        {minimal ? null : (
          <>
            <MainNav />
            <div className="header-right">
              <HeaderStats />
              <a href="/settings" className="icon-link" aria-label="Cài đặt" aria-current={path.startsWith("/settings") ? "page" : undefined}>
                <GearIcon />
              </a>
              <AuthMenu />
            </div>
          </>
        )}
      </div>
    </header>
  );
};
