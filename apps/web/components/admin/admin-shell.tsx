"use client";

import { hasPermission, type Permission } from "@ielts/shared";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { adminApi } from "../../lib/admin-api";
import { ADMIN_LOGIN_PATH } from "../../lib/gate";
import "./admin.css";

const PermissionsContext = createContext<readonly Permission[]>([]);

/** Permissions of the signed-in user; empty until loaded or when signed out. */
export const usePermissions = (): readonly Permission[] => useContext(PermissionsContext);
export const useCan = (permission: Permission): boolean => hasPermission(usePermissions(), permission);

type LoadState = { status: "loading" } | { status: "signed-out" } | { status: "ready"; permissions: Permission[] } | { status: "error" };

const NAV: readonly { href: string; label: string; needs: Permission }[] = [
  { href: "/admin", label: "Bài học", needs: "lesson.read_draft" },
  { href: "/admin/people", label: "Người dùng và quyền", needs: "user.manage" },
  { href: "/admin/xp", label: "Điểm XP", needs: "xp.manage" },
  { href: "/admin/games", label: "Game", needs: "game.manage" },
  { href: "/admin/vocab", label: "Từ vựng", needs: "vocab.read" },
  { href: "/admin/course", label: "Khoá từ vựng", needs: "vocab.read" },
  { href: "/admin/audit", label: "Nhật ký", needs: "audit.read" },
];

export const AdminShell = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const pathname = usePathname();

  const isLoginPage = pathname === ADMIN_LOGIN_PATH;

  useEffect(() => {
    if (isLoginPage) return;
    let alive = true;
    adminApi
      .permissions()
      .then((permissions) => alive && setState({ status: "ready", permissions }))
      .catch((error: unknown) => {
        if (!alive) return;
        const status = typeof error === "object" && error !== null && "status" in error ? error.status : null;
        setState(status === 401 ? { status: "signed-out" } : { status: "error" });
      });
    return () => {
      alive = false;
    };
  }, [isLoginPage]);

  if (isLoginPage) return <>{children}</>;
  if (state.status === "loading") return <p className="empty">Đang tải…</p>;
  if (state.status === "signed-out") {
    return (
      <p className="empty">
        Phiên đăng nhập đã hết. <Link href={ADMIN_LOGIN_PATH}>Đăng nhập lại</Link>
      </p>
    );
  }
  if (state.status === "error") return <p className="empty">Không tải được quyền của bạn. Thử tải lại trang.</p>;
  if (state.permissions.length === 0) return <p className="empty">Bạn chưa được cấp quyền vào trang quản trị. Nhờ quản trị viên gán vai trò cho bạn.</p>;

  const visible = NAV.filter((item) => hasPermission(state.permissions, item.needs));
  return (
    <PermissionsContext.Provider value={state.permissions}>
      <div className="adm">
        <nav className="adm-nav" aria-label="Quản trị">
          {visible.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" || pathname.startsWith("/admin/lessons") : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={active ? "adm-nav-on" : ""} aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="adm-main">{children}</div>
      </div>
    </PermissionsContext.Provider>
  );
};
