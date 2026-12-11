import type { ReactNode } from "react";

export const metadata = { title: "IELTS Practice" };

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="vi">
    <body>{children}</body>
  </html>
);

export default RootLayout;
