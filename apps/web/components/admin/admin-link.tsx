"use client";

import { useEffect, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { onSessionRecovered } from "../../lib/session-recovery";

/** A header link to the admin area, shown only to a signed-in user who has at least one permission. */
export const AdminLink = ({ active = false }: { active?: boolean }) => {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const load = () => {
      adminApi.permissions().then((p) => setAllowed(p.length > 0)).catch(() => setAllowed(false));
    };
    load();
    return onSessionRecovered(load);
  }, []);
  return allowed ? (
    <a href="/admin" className={active ? "pillnav on" : "pillnav"} aria-current={active ? "page" : undefined}>
      Quản trị
    </a>
  ) : null;
};
