"use client";

import { hasPermission, type Permission } from "@ielts/shared";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { adminApi } from "../../lib/admin-api";
import { ADMIN_LOGIN_PATH } from "../../lib/gate";
import { fetchSession } from "../../lib/session";
import { LogoutControl } from "../logout-control";
import "./admin.css";

const PermissionsContext = createContext<readonly Permission[]>([]);

/** Permissions of the signed-in user; empty until loaded or when signed out. */
export const usePermissions = (): readonly Permission[] => useContext(PermissionsContext);
export const useCan = (permission: Permission): boolean => hasPermission(usePermissions(), permission);

type LoadState = { status: "loading" } | { status: "signed-out" } | { status: "ready"; permissions: Permission[] } | { status: "error" };

/** `needs` with several permissions: any one of them is enough, unless `all` asks for every one. */
type NavItem = { href: string; label: string; needs: Permission | readonly Permission[]; all?: boolean; also?: readonly string[] };
const NAV: readonly { id: string; label: string; items: readonly NavItem[] }[] = [
  { id: "overview", label: "Tổng quan", items: [{ href: "/admin", label: "Tổng quan", needs: "stats.read" }] },
  {
    id: "content",
    label: "Nội dung",
    items: [
      { href: "/admin/courses", label: "Khoá học", needs: ["lesson.read_draft", "vocab.read"] },
      { href: "/admin/lessons", label: "Tất cả bài học", needs: "lesson.read_draft" },
      { href: "/admin/course/decks", label: "Bộ thẻ từ", needs: "vocab.read", also: ["/admin/course"] },
      { href: "/admin/vocab", label: "Kho từ cho game", needs: "vocab.read" },
      { href: "/admin/config/levels", label: "Thang trình độ", needs: "program.manage" },
      { href: "/admin/config/topics", label: "Chủ đề từ", needs: ["vocab.read", "program.manage"], all: true },
    ],
  },
  {
    id: "rewards",
    label: "Game & thưởng",
    items: [
      { href: "/admin/xp/lessons", label: "Điểm XP", needs: "xp.manage", also: ["/admin/xp"] },
      { href: "/admin/games", label: "Kiểu thẻ game", needs: "game.manage" },
    ],
  },
  {
    id: "system",
    label: "Hệ thống",
    items: [
      { href: "/admin/people", label: "Người dùng", needs: "user.manage" },
      { href: "/admin/roles", label: "Vai trò & quyền", needs: "role.manage" },
      { href: "/admin/audit", label: "Nhật ký", needs: "audit.read" },
    ],
  },
];

const under = (path: string, root: string): boolean => path === root || path.startsWith(`${root}/`);
/** Every item owns its whole subtree, except the overview: "/admin" is the root of every admin page. */
const isActive = ({ href, also = [] }: NavItem, path: string): boolean => (href === "/admin" ? path === href : under(path, href)) || also.some((root) => under(path, root));

const allowed = ({ needs, all }: NavItem, granted: readonly Permission[]): boolean => {
  const has = (p: Permission) => hasPermission(granted, p);
  return all ? [needs].flat().every(has) : [needs].flat().some(has);
};
/** The menu someone with these permissions sees. */
const menuFor = (granted: readonly Permission[]) =>
  NAV.map((group) => ({ ...group, items: group.items.filter((item) => allowed(item, granted)) })).filter((group) => group.items.length > 0);
/** The first screen of that menu; null when nothing is in it. */
export const firstAdminPath = (granted: readonly Permission[]): string | null => menuFor(granted)[0]?.items[0]?.href ?? null;
/** The first menu page after the overview, for people who cannot see the overview (it is the page at "/admin"). */
export const firstAllowedHref = (granted: readonly Permission[]): string | null =>
  menuFor(granted).flatMap((group) => group.items).find((item) => item.href !== "/admin")?.href ?? null;

/** Who is signed in, with a way out and back to the learner site (the learner header is hidden here). */
const Account = () => {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetchSession()
      .then((me) => alive && setName(me ? (me.name ?? me.email) : null))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return (
    <div className="adm-account">
      {name ? <p className="adm-account-name">{name}</p> : null}
      <Link href="/">Về trang học</Link>
      <LogoutControl className="adm-logout" />
    </div>
  );
};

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
  if (state.status === "loading") return <p className="empty adm-gate">Đang tải…</p>;
  if (state.status === "signed-out") {
    return (
      <p className="empty adm-gate">
        Phiên đăng nhập đã hết. <Link href={ADMIN_LOGIN_PATH}>Đăng nhập lại</Link>
      </p>
    );
  }
  if (state.status === "error") return <p className="empty adm-gate">Không tải được quyền của bạn. Thử tải lại trang.</p>;
  if (state.permissions.length === 0) return <p className="empty adm-gate">Bạn chưa được cấp quyền vào trang quản trị. Nhờ quản trị viên gán vai trò cho bạn.</p>;

  const groups = menuFor(state.permissions);
  return (
    <PermissionsContext.Provider value={state.permissions}>
      <div className="adm">
        <nav className="adm-nav" aria-label="Quản trị">
          <p className="adm-brand">IELTS · Quản trị</p>
          {groups.map((group) => (
            <div key={group.id} className="adm-group" role="group" aria-labelledby={`adm-group-${group.id}`}>
              <p id={`adm-group-${group.id}`} className="adm-group-title">
                {group.label}
              </p>
              {group.items.map((item) => {
                const active = isActive(item, pathname);
                return (
                  <Link key={item.href} href={item.href} className={active ? "adm-nav-on" : ""} aria-current={active ? "page" : undefined}>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
          <Account />
        </nav>
        <div className="adm-main">{children}</div>
      </div>
    </PermissionsContext.Provider>
  );
};
