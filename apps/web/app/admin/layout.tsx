import type { ReactNode } from "react";
import { AdminShell } from "../../components/admin/admin-shell";

export const metadata = { title: "Quản trị bài học" };

const AdminLayout = ({ children }: { children: ReactNode }) => <AdminShell>{children}</AdminShell>;

export default AdminLayout;
