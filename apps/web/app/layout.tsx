import { Nunito } from "next/font/google";
import type { ReactNode } from "react";
import { AuthMenu } from "../components/auth-menu";
import { HeaderStats } from "../components/header-stats";
import { MainNav } from "../components/main-nav";
import { Mascot } from "../components/practice/mascot";
import "./globals.css";

export const metadata = { title: "IELTS Practice" };

const nunito = Nunito({ subsets: ["latin", "vietnamese"], weight: ["600", "700", "800", "900"], display: "swap", variable: "--font-nunito" });

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="vi" className={nunito.variable}>
    <body>
      <header className="site-header">
        <div className="site-header-in">
          <a href="/" className="site-title">
            <Mascot mood="happy" size={34} />
            <span>IELTS Practice</span>
          </a>
          <MainNav />
          <div className="header-right">
            <HeaderStats />
            <AuthMenu />
          </div>
        </div>
      </header>
      <main className="page">{children}</main>
      <footer className="site-footer"><a href="/privacy">Chính sách quyền riêng tư</a></footer>
    </body>
  </html>
);

export default RootLayout;
