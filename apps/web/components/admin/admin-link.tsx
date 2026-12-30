"use client";

import { useIsAdmin } from "../../lib/use-is-admin";

/** A header link to the admin area (desktop; phones have it under Của tôi). */
export const AdminLink = ({ active = false }: { active?: boolean }) => {
  const allowed = useIsAdmin();
  return allowed ? (
    <a href="/admin" className={active ? "pillnav pillnav-admin on" : "pillnav pillnav-admin"} aria-current={active ? "page" : undefined}>
      Quản trị
    </a>
  ) : null;
};
