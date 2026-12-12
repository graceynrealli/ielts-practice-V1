"use client";

import type { Me } from "@ielts/shared";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { decideAuthMode, extractCredential, GSI_SCRIPT_SRC, LOGIN_ERROR_MESSAGE } from "../lib/auth-ui";
import { fetchSession, loginWithGoogle, logout, MOCK_ENABLED, mockLogin } from "../lib/session";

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
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    fetchSession()
      .then((me) => alive && setUser(me))
      .catch(() => undefined)
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  // AC2: stay on the same page; refresh so server-rendered parts see the new cookie.
  const onSignedIn = useCallback(
    (me: Me | null) => {
      if (me) {
        setUser(me);
        setError(null);
        router.refresh();
      } else {
        setError(LOGIN_ERROR_MESSAGE);
      }
    },
    [router],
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
    id.renderButton(buttonRef.current, { type: "standard", theme: "outline", size: "large", text: "signin_with", locale: "vi", width: 260 });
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

  const onLogout = async () => {
    setBusy(true);
    try {
      await logout();
      setUser(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-menu">
      {mode === "google" && !user ? <Script src={GSI_SCRIPT_SRC} strategy="afterInteractive" onLoad={() => setScriptLoaded(true)} onError={() => setError(LOGIN_ERROR_MESSAGE)} /> : null}
      {!ready ? null : user ? (
        <>
          <span className="auth-name">{user.name ?? user.email}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => void onLogout()} disabled={busy}>
            Đăng xuất
          </button>
        </>
      ) : mode === "google" ? (
        <div ref={buttonRef} />
      ) : mode === "mock" ? (
        <button type="button" className="btn btn-small" onClick={() => void onMock()} disabled={busy}>
          Đăng nhập thử (dev)
        </button>
      ) : process.env.NODE_ENV === "development" ? (
        <span className="muted">Dev: chưa đặt NEXT_PUBLIC_GOOGLE_CLIENT_ID nên chưa có nút đăng nhập.</span>
      ) : null}
      {error ? (
        <p role="alert" className="auth-error">
          {error}
        </p>
      ) : null}
    </div>
  );
};
