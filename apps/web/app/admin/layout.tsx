import { Be_Vietnam_Pro } from "next/font/google";
import type { ReactNode } from "react";
import { AdminShell } from "../../components/admin/admin-shell";

export const metadata = { title: "Quản trị" };

const adminFont = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-admin" });

const AdminLayout = ({ children }: { children: ReactNode }) => (
  <div className={adminFont.variable}>
    <AdminShell>{children}</AdminShell>
  </div>
);

export default AdminLayout;
