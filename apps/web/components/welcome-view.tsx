"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ADMIN_LOGIN_PATH, returnPath } from "../lib/gate";
import { fetchSession } from "../lib/session";
import { GoogleSignIn } from "./google-sign-in";
import { InAppBrowserNotice } from "./in-app-browser-notice";
import { Mascot } from "./practice/mascot";

/** Signed-out landing (T015-1): welcome first, then the sign-in card. Both buttons lead to the same Google sign-in. */
export const WelcomeView = () => {
  const router = useRouter();
  const [step, setStep] = useState<"welcome" | "login">("welcome");

  // An older session (only the /api cookies) lands here once; the check restores the marker and goes home.
  useEffect(() => {
    let alive = true;
    fetchSession()
      .then((me) => alive && me && router.replace(returnPath(window.location.search)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [router]);

  const goHome = useCallback(() => window.location.assign(returnPath(window.location.search)), []);

  if (step === "login") {
    return (
      <section className="welcome-card" aria-labelledby="login-title">
        <Mascot mood="cheer" size={110} />
        <h1 id="login-title">Đăng nhập để bắt đầu học</h1>
        <p className="sub">Tiến độ, streak và XP của bạn được lưu theo tài khoản Google.</p>
        <InAppBrowserNotice />
        <GoogleSignIn onSignedIn={goHome} />
        <Link href={ADMIN_LOGIN_PATH} className="btn btn-secondary btn-block">
          Đăng nhập quản trị
        </Link>
        <button type="button" className="link-btn" onClick={() => setStep("welcome")}>
          Quay lại
        </button>
        <p className="fine">
          Khi đăng nhập, bạn đồng ý với <a href="/privacy">Chính sách quyền riêng tư</a> của IELTS Practice.
        </p>
      </section>
    );
  }

  return (
    <section className="welcome-hero" aria-labelledby="welcome-title">
      <div className="welcome-art" aria-hidden="true">
        <Mascot mood="happy" size={240} />
      </div>
      <div className="welcome-copy">
        <h1 id="welcome-title">Học tiếng Anh vui, mỗi ngày một chút.</h1>
        <p className="sub">Luyện ngữ pháp và IELTS từng bước nhỏ. Có Mầm đồng hành, có streak và XP để bạn không bỏ cuộc.</p>
        <InAppBrowserNotice />
        <div className="welcome-actions">
          <button type="button" className="btn btn-block" onClick={() => setStep("login")}>
            Bắt đầu
          </button>
          <button type="button" className="btn btn-secondary btn-block" onClick={() => setStep("login")}>
            Tôi đã có tài khoản
          </button>
        </div>
      </div>
    </section>
  );
};
