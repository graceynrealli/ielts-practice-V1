"use client";

import { usePathname } from "next/navigation";
import { isPublicPath } from "../lib/gate";
import { AuthMenu } from "./auth-menu";
import { HeaderStats } from "./header-stats";
import { MainNav } from "./main-nav";
import { Mascot } from "./practice/mascot";

/** Full header for signed-in pages; only the logo on the public pages (welcome, privacy). */
export const SiteHeader = () => {
  const minimal = isPublicPath(usePathname() ?? "");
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
              <AuthMenu />
            </div>
          </>
        )}
      </div>
    </header>
  );
};
