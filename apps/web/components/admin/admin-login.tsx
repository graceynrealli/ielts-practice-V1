"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LOGIN_WAKING_MESSAGE } from "../../lib/auth-ui";
import { ADMIN_HOME_PATH } from "../../lib/gate";
import { createLoginGate } from "../../lib/login-gate";
import { loginWithPassword, type PasswordLoginResult } from "../../lib/session";
import { GoogleSignIn } from "../google-sign-in";
import "./admin.css";

const MESSAGES: Record<Exclude<PasswordLoginResult, "ok">, string> = {
  rejected: "Tên đăng nhập hoặc mật khẩu không đúng.",
  "too-many": "Bạn thử quá nhiều lần. Chờ một lát rồi thử lại.",
  error: "Không đăng nhập được. Bạn thử lại nhé.",
};

/** Admin sign-in: username (or email) + password, or Google. Both end in the same session cookie. */
export const AdminLogin = () => {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waking, setWaking] = useState(false);
  const [gate] = useState(createLoginGate);
  const goAdmin = useCallback(() => window.location.assign(ADMIN_HOME_PATH), []);

  useEffect(() => () => gate.abort(), [gate]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!username || !password) return setError(MESSAGES.rejected);
    const signal = gate.start();
    if (!signal) return;
    setBusy(true);
    setError(null);
    try {
      const result = await loginWithPassword(username, password, { onWaking: () => setWaking(true), signal });
      if (result === "ok") return goAdmin();
      setError(MESSAGES[result]);
    } catch {
      if (!signal.aborted) setError(MESSAGES.error);
    } finally {
      gate.finish(signal);
      setBusy(false);
      setWaking(false);
    }
  };

  return (
    <section className="adm-login" aria-labelledby="admin-login-title">
      <h1 id="admin-login-title">Đăng nhập quản trị</h1>
      <form className="adm-grid" onSubmit={(event) => void onSubmit(event)}>
        <label className="field">
          <span>Tên đăng nhập hoặc email</span>
          <input name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required />
        </label>
        <label className="field">
          <span>Mật khẩu</span>
          <input name="password" type="password" autoComplete="current-password" maxLength={200} required />
        </label>
        {waking ? <p role="status" className="muted">{LOGIN_WAKING_MESSAGE}</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" className="btn btn-block" disabled={busy}>
          {busy ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </form>
      <p className="sub">hoặc</p>
      <GoogleSignIn onSignedIn={goAdmin} gate={gate} />
    </section>
  );
};
