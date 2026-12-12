import type { ReactNode } from "react";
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
        <AuthMenu />
      </header>
      <main className="page">{children}</main>
    </body>
  </html>
);

export default RootLayout;
