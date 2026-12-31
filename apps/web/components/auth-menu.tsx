"use client";

import type { Me } from "@ielts/shared";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { syncAccount } from "../lib/account-sync";
import { mergeNotice } from "../lib/merge-guest";
import { fetchSession } from "../lib/session";
import { onSessionRecovered } from "../lib/session-recovery";
import { LogoutControl } from "./logout-control";

/**
 * Signed-in part of the header: name, log out. Signing in happens on /welcome (T015-1), so a
 * signed-out visitor sees nothing here. Guest data on the device is merged into the account on load.
 */
export const AuthMenu = () => {
  const [user, setUser] = useState<Me | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const path = usePathname();

  // The header stays across pages, so the notice is dropped when the learner moves on.
  useEffect(() => setNotice(null), [path]);

  // AC12/AC13: merge guest data into the account; a failure keeps it and the next open tries again.
  const merge = useCallback(async (me: Me) => {
    const outcome = await syncAccount(me);
    if (outcome.status === "merged") setNotice(mergeNotice(outcome.lessons, outcome.skipped, outcome.xp));
  }, []);

  useEffect(() => {
    let alive = true;
    const load = () => {
      fetchSession()
        .then((me) => {
          if (!alive) return;
          setUser(me);
          if (me) void merge(me);
        })
        .catch(() => undefined); // SessionGuard keeps asking and reports the recovery
    };
    load();
    const unsubscribe = onSessionRecovered(load);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [merge]);

  return (
    <div className="auth-menu">
      {user ? (
        <>
          <span className="avatar">
            <span className="av" aria-hidden="true">{(user.name ?? user.email).trim().charAt(0).toUpperCase()}</span>
            <span className="auth-name">{user.name ?? user.email}</span>
          </span>
          <LogoutControl className="logout-header" />
        </>
      ) : null}
      {notice ? (
        <p role="status" className="auth-notice">
          {notice}
        </p>
      ) : null}
    </div>
  );
};
