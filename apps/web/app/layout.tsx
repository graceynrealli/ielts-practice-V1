import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "IELTS Practice" };

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="vi">
    <body>
      <main className="page">{children}</main>
    </body>
  </html>
);

export default RootLayout;
