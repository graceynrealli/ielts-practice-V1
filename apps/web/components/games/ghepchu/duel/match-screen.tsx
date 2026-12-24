"use client";

import type { DuelSession, DuelView } from "@ielts/shared";

export type MatchScreenProps = { view: DuelView; session: DuelSession; clockOffset: number; online: boolean; onLeave: () => void };

/** Placeholder for the playing, reveal and result screens (FEAT-024 T6), which get everything they need through these props. */
export const MatchScreen = ({ view, online, onLeave }: MatchScreenProps) => {
  const status = view.match?.status;
  const over = status === "completed" || status === "cancelled";
  const leave = () => {
    if (over || window.confirm("Rời trận lúc này có thể bị tính thua. Bạn chắc chứ?")) onLeave();
  };

  return (
    <div className="gc">
      <div className="gc-column gc-center" role="status">
        {!online && <p className="gc-notice" role="alert">Mất kết nối. Đang nối lại…</p>}
        <p>{over ? "Trận đã kết thúc." : "Trận đã bắt đầu."} Màn chơi đang được làm.</p>
        <button type="button" onClick={leave}>Rời phòng</button>
      </div>
    </div>
  );
};
