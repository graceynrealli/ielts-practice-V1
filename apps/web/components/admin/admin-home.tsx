"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { firstAdminPath, usePermissions } from "./admin-shell";

/** `/admin` opens the first screen this person's menu offers. */
export const AdminHome = () => {
  const router = useRouter();
  const href = firstAdminPath(usePermissions());
  useEffect(() => {
    if (href) router.replace(href);
  }, [href, router]);
  return <p className="empty">{href ? "Đang tải…" : "Chưa có mục quản trị nào dành cho bạn."}</p>;
};
