import type { ReactNode } from "react";
import { AdminLink } from "../components/admin/admin-link";
import { AuthMenu } from "../components/auth-menu";
import "./globals.css";

export const metadata = { title: "IELTS Practice" };

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="vi">
    <body>
      <header className="site-header">
        <a href="/" className="site-title">
          IELTS Practice
        </a>
        <nav className="site-nav" aria-label="Điều hướng chính">
          <a href="/roadmap">Lộ trình</a>
          <a href="/me">Của tôi</a>
          <AdminLink />
        </nav>
        <AuthMenu />
      </header>
      <main className="page">{children}</main>
      <footer className="site-footer"><a href="/privacy">Chính sách quyền riêng tư</a></footer>
    </body>
  </html>
);

export default RootLayout;
