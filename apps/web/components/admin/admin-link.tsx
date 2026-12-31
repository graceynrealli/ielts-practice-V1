"use client";

import { useIsAdmin } from "../../lib/use-is-admin";
import { AppLink } from "../app-link";

/** A header link to the admin area (desktop; phones have it under Của tôi). */
export const AdminLink = ({ active = false }: { active?: boolean }) => {
  const allowed = useIsAdmin();
  return allowed ? (
    <AppLink href="/admin" className={active ? "pillnav pillnav-admin on" : "pillnav pillnav-admin"} aria-current={active ? "page" : undefined}>
      Quản trị
    </AppLink>
  ) : null;
};
