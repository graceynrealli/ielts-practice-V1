"use client";

import { useEffect, useState } from "react";
import { getBanChuConfig } from "../../../lib/games/ban-chu-client";

/** The card on /games; absent while the game is off or the API cannot say (AC51). */
export const BanChuEntry = () => {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    getBanChuConfig().then((c) => setEnabled(c.enabled)).catch(() => undefined);
  }, []);
  if (!enabled) return null;
  return (
    <li>
      <a className="gh-card" data-tone="sun" href="/games/ban-chu">
        <span className="gh-art" aria-hidden="true">🎯</span>
        <span className="gh-body">
          <strong>Bắn chữ</strong>
          <span className="muted">Bắn vào từ tiếng Anh đúng nghĩa trước khi bóng chạm vạch.</span>
        </span>
        <span className="gh-play" aria-hidden="true">Chơi</span>
      </a>
    </li>
  );
};
