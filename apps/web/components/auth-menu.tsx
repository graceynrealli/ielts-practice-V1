"use client";

import type { Me } from "@ielts/shared";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { syncAccount } from "../lib/account-sync";
import { mergeNotice, PROGRESS_CHANGED_EVENT } from "../lib/merge-guest";
import { LOGOUT_ERROR_MESSAGE, flushBeforeLogout, logoutAndClear, unsentMessage } from "../lib/logout-flow";
import { decideAuthMode, extractCredential, GSI_SCRIPT_SRC, LOGIN_ERROR_MESSAGE } from "../lib/auth-ui";
import { fetchSession, loginWithGoogle, logout, MOCK_ENABLED, mockLogin, sendSyncJob } from "../lib/session";

type GoogleId = {
  initialize: (config: { client_id: string; callback: (response: unknown) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const CLIENT_ID = process.env["NEXT_PUBLIC_GOOGLE_CLIENT_ID"];

export const AuthMenu = () => {
  const router = useRouter();
  const mode = decideAuthMode(CLIENT_ID, MOCK_ENABLED);
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [unsent, setUnsent] = useState<number | null>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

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
      .catch(() => undefined)
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [merge]);

  // AC2: stay on the same page; refresh so server-rendered parts see the new cookie.
  const onSignedIn = useCallback(
    (me: Me | null) => {
      if (me) {
        setUser(me);
        setError(null);
        void merge(me).finally(() => {
          window.dispatchEvent(new Event(PROGRESS_CHANGED_EVENT));
          router.refresh();
        });
      } else {
        setError(LOGIN_ERROR_MESSAGE);
      }
    },
    [router, merge],
  );

  const onCredential = useCallback(
    async (response: unknown) => {
      const idToken = extractCredential(response);
      if (!idToken) return setError(LOGIN_ERROR_MESSAGE);
      setBusy(true);
      try {
        onSignedIn(await loginWithGoogle(idToken));
      } catch {
        setError(LOGIN_ERROR_MESSAGE);
      } finally {
        setBusy(false);
      }
    },
    [onSignedIn],
  );

  useEffect(() => {
    const id = window.google?.accounts.id;
    if (mode !== "google" || !CLIENT_ID || !scriptLoaded || !ready || user || !id || !buttonRef.current) return;
    id.initialize({ client_id: CLIENT_ID, callback: (r) => void onCredential(r) });
    id.renderButton(buttonRef.current, { type: "standard", theme: "outline", size: "large", text: "signin_with", locale: "vi", width: 220 });
  }, [mode, scriptLoaded, ready, user, onCredential]);

  const onMock = async () => {
    setBusy(true);
    try {
      onSignedIn((await mockLogin()) ? await fetchSession() : null);
    } catch {
      setError(LOGIN_ERROR_MESSAGE);
    } finally {
      setBusy(false);
    }
  };

  const doLogout = async () => {
    setBusy(true);
    setUnsent(null);
    try {
      if (await logoutAndClear(window.localStorage, logout)) {
        setUser(null);
        setNotice(null);
        setError(null);
        window.dispatchEvent(new Event(PROGRESS_CHANGED_EVENT));
        router.refresh();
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
      {mode === "google" && !user ? <Script src={GSI_SCRIPT_SRC} strategy="afterInteractive" onLoad={() => setScriptLoaded(true)} onError={() => setError(LOGIN_ERROR_MESSAGE)} /> : null}
      {!ready ? null : user ? (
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
      ) : mode === "google" ? (
        <div ref={buttonRef} className="gsi-slot" />
      ) : mode === "mock" ? (
        <button type="button" className="google" onClick={() => void onMock()} disabled={busy}>
          <span className="g" aria-hidden="true" />
          Đăng nhập thử (dev)
        </button>
      ) : process.env.NODE_ENV === "development" ? (
        <span className="muted">Dev: chưa đặt NEXT_PUBLIC_GOOGLE_CLIENT_ID nên chưa có nút đăng nhập.</span>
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
