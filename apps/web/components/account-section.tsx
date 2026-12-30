"use client";

import type { Me } from "@ielts/shared";
import { useEffect, useState } from "react";
import { fetchSession } from "../lib/session";
import { onSessionRecovered } from "../lib/session-recovery";
import { LogoutControl } from "./logout-control";

/** Account card of the settings page: who is signed in and the "Đăng xuất" button. */
export const AccountCard = ({ user }: { user: Me }) => (
  <>
    <h2 className="settings-group">Tài khoản</h2>
    <section className="card settings-card" aria-label="Tài khoản">
      <div className="settings-row">
        <div className="settings-text">
          <span className="settings-title">{user.name || user.email}</span>
          {user.name ? <span className="sub">{user.email}</span> : null}
        </div>
        <LogoutControl />
      </div>
    </section>
  </>
);

/** Shows the account card only for a signed-in learner; guests and signed-out visitors see nothing. */
export const AccountSection = () => {
  const [user, setUser] = useState<Me | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => {
      fetchSession()
        .then((me) => {
          if (alive) setUser(me);
        })
        .catch(() => undefined);
    };
    load();
    const unsubscribe = onSessionRecovered(load);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  return user ? <AccountCard user={user} /> : null;
};
