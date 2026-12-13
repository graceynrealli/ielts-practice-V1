"use client";

import type { Me } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { syncAccount } from "../lib/account-sync";
import { WELCOME_PATH } from "../lib/gate";
import { mergeNotice } from "../lib/merge-guest";
import { LOGOUT_ERROR_MESSAGE, flushBeforeLogout, logoutAndClear, unsentMessage } from "../lib/logout-flow";
import { fetchSession, logout, sendSyncJob } from "../lib/session";

/**
 * Signed-in part of the header: name, log out. Signing in happens on /welcome (T015-1), so a
 * signed-out visitor sees nothing here. Guest data on the device is merged into the account on load.
 */
export const AuthMenu = () => {
  const [user, setUser] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [unsent, setUnsent] = useState<number | null>(null);

  // AC12/AC13: merge guest data into the account; a failure keeps it and the next open tries again.
  const merge = useCallback(async (me: Me) => {
    const outcome = await syncAccount(me);
    if (outcome.status === "merged") setNotice(mergeNotice(outcome.lessons, outcome.skipped, outcome.xp));
  }, []);

  useEffect(() => {
    let alive = true;
    fetchSession()
      .then((me) => {
        if (!alive) return;
        setUser(me);
        if (me) void merge(me);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [merge]);

  const doLogout = async () => {
    setBusy(true);
    setUnsent(null);
    try {
      if (await logoutAndClear(window.localStorage, logout)) {
        window.location.assign(WELCOME_PATH); // back to the signed-out landing page
      } else {
        setError(LOGOUT_ERROR_MESSAGE); // data is kept
      }
    } finally {
      setBusy(false);
    }
  };

  const onLogout = async () => {
    setBusy(true);
    setError(null);
    let left = 0;
    try {
      left = await flushBeforeLogout(window.localStorage, sendSyncJob);
    } finally {
      setBusy(false);
    }
    if (left > 0) setUnsent(left);
    else await doLogout();
  };

  return (
    <div className="auth-menu">
      {user ? (
        <>
          <span className="avatar">
            <span className="av" aria-hidden="true">{(user.name ?? user.email).trim().charAt(0).toUpperCase()}</span>
            <span className="auth-name">{user.name ?? user.email}</span>
          </span>
          {unsent !== null ? (
            <div role="alertdialog" aria-label="Xác nhận đăng xuất" className="auth-confirm">
              <p>{unsentMessage(unsent)}</p>
              <button type="button" className="btn btn-small" onClick={() => setUnsent(null)} disabled={busy}>
                Ở lại
              </button>
              <button type="button" className="btn btn-secondary btn-small" onClick={() => void doLogout()} disabled={busy}>
                Vẫn đăng xuất
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void onLogout()} disabled={busy}>
              Đăng xuất
            </button>
          )}
        </>
      ) : null}
      {notice ? (
        <p role="status" className="auth-notice">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="auth-error">
          {error}
        </p>
      ) : null}
    </div>
  );
};
