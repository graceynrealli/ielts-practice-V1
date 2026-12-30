"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { decideAuthMode, extractCredential, GSI_SCRIPT_SRC, LOGIN_ERROR_MESSAGE, LOGIN_WAKING_MESSAGE } from "../lib/auth-ui";
import { createLoginGate, type LoginGate } from "../lib/login-gate";
import { loginWithGoogle, MOCK_ENABLED, mockLogin } from "../lib/session";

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

/**
 * The Google button (or the dev mock button). Calls `onSignedIn` once the session cookie is set.
 * A screen with another way to sign in passes its `gate`, so only one login runs at a time.
 */
export const GoogleSignIn = ({ onSignedIn, gate: sharedGate }: { onSignedIn: () => void; gate?: LoginGate }) => {
  const [ownGate] = useState(createLoginGate);
  const gate = sharedGate ?? ownGate;
  const mode = decideAuthMode(CLIENT_ID, MOCK_ENABLED);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waking, setWaking] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

  const onCredential = useCallback(
    async (response: unknown) => {
      const idToken = extractCredential(response);
      if (!idToken) return setError(LOGIN_ERROR_MESSAGE);
      const signal = gate.start();
      if (!signal) return;
      setBusy(true);
      setError(null);
      try {
        if (await loginWithGoogle(idToken, { onWaking: () => setWaking(true), signal })) onSignedIn();
        else setError(LOGIN_ERROR_MESSAGE);
      } catch {
        if (!signal.aborted) setError(LOGIN_ERROR_MESSAGE);
      } finally {
        gate.finish(signal);
        setBusy(false);
        setWaking(false);
      }
    },
    [gate, onSignedIn],
  );

  // Leaving the screen cancels a login that is still waiting.
  useEffect(() => () => gate.abort(), [gate]);

  useEffect(() => {
    const id = window.google?.accounts.id;
    if (mode !== "google" || !CLIENT_ID || !scriptLoaded || !id || !buttonRef.current) return;
    id.initialize({ client_id: CLIENT_ID, callback: (r) => void onCredential(r) });
    id.renderButton(buttonRef.current, { type: "standard", theme: "outline", size: "large", text: "continue_with", locale: "vi", width: 280 });
  }, [mode, scriptLoaded, onCredential]);

  const onMock = async () => {
    setBusy(true);
    try {
      if (await mockLogin()) onSignedIn();
      else setError(LOGIN_ERROR_MESSAGE);
    } catch {
      setError(LOGIN_ERROR_MESSAGE);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="gsi-block">
      {mode === "google" ? (
        <>
          <Script src={GSI_SCRIPT_SRC} strategy="afterInteractive" onLoad={() => setScriptLoaded(true)} onError={() => setError(LOGIN_ERROR_MESSAGE)} />
          <div ref={buttonRef} className="gsi-slot" />
        </>
      ) : mode === "mock" ? (
        <button type="button" className="btn btn-secondary btn-block" onClick={() => void onMock()} disabled={busy}>
          Đăng nhập thử (dev)
        </button>
      ) : (
        <p className="muted">Đăng nhập chưa được cấu hình.</p>
      )}
      {busy ? <p role="status" className="muted">{waking ? LOGIN_WAKING_MESSAGE : "Đang đăng nhập…"}</p> : null}
      {error ? (
        <p role="alert" className="auth-error">
          {error}
        </p>
      ) : null}
    </div>
  );
};
