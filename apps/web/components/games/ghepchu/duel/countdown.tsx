"use client";

import { secondsLeft, type DuelView } from "@ielts/shared";
import { useEffect, useState } from "react";
import { avatarText, roomSeats } from "../../../../lib/games/duel-client";

const TICK_MS = 200;

/** The seconds before the first word, counted on the server's clock. */
export const Countdown = ({ view, clockOffset, online }: { view: DuelView; clockOffset: number; online: boolean }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const { other } = roomSeats(view);
  const left = view.match ? secondsLeft(view.match.deadlineAt, clockOffset, now) : 0;

  return (
    <div className="gc">
      <div className="gc-column gc-center gcd-count">
        {!online && <p className="gc-notice" role="alert">Mất kết nối. Đang nối lại…</p>}
        <div className="gcd-versus" role="img" aria-label={`Bạn đấu với ${other?.nickname ?? "bạn chơi"}`}>
          <span className="gcd-avatar" data-me="true">B</span>
          <b>VS</b>
          <span className="gcd-avatar" data-me="false">{other ? avatarText(other.nickname) : "?"}</span>
        </div>
        <span className="gcd-number" aria-live="assertive">{left > 0 ? left : online ? "Đi!" : "…"}</span>
        <h1 className="gcd-heading">Chuẩn bị nhé!</h1>
      </div>
    </div>
  );
};
