import { Nunito } from "next/font/google";
import type { ReactNode } from "react";
import { AppLink } from "../components/app-link";
import { MotionApplier } from "../components/motion-applier";
import { SessionGuard } from "../components/session-guard";
import { SiteHeader } from "../components/site-header";
import "./globals.css";

export const metadata = { title: "IELTS Practice" };

const nunito = Nunito({ subsets: ["latin", "vietnamese"], weight: ["600", "700", "800", "900"], display: "swap", variable: "--font-nunito" });

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="vi" className={nunito.variable}>
    {/* Browser extensions add attributes to <body> before React starts. Only this element's attributes are ignored. */}
    <body suppressHydrationWarning>
      <SessionGuard />
      <MotionApplier />
      <SiteHeader />
      <main className="page">{children}</main>
      <footer className="site-footer"><AppLink href="/privacy">Chính sách quyền riêng tư</AppLink></footer>
    </body>
  </html>
);

export default RootLayout;
