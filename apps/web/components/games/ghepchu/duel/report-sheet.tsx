"use client";

import type { DuelReportInput } from "@ielts/shared";
import { useState } from "react";
import { reportOpponent } from "../../../../lib/games/duel-client";

type Reason = NonNullable<DuelReportInput["reason"]>;

const REASONS: readonly (readonly [Reason, string])[] = [
  ["cheating", "Chơi gian"],
  ["nickname", "Biệt danh không hay"],
  ["other", "Lý do khác"],
];

type ReportSheetProps = { matchId: string; nickname: string; onSent: (blocked: boolean) => void; onClose: () => void };

/** Report or block the opponent of a finished match. */
export const ReportSheet = ({ matchId, nickname, onSent, onClose }: ReportSheetProps) => {
  const [reason, setReason] = useState<Reason | null>(null);
  const [block, setBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const send = async (): Promise<void> => {
    setBusy(true);
    setFailed(false);
    try {
      await reportOpponent(reason ? { matchId, block, reason } : { matchId, block });
      onSent(block);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <div className="gc-veil">
      <div className="gc-sheet" role="dialog" aria-modal="true" aria-label="Báo cáo hoặc chặn">
        <h2>Báo cáo hoặc chặn {nickname}</h2>
        <div className="gcd-reasons" role="group" aria-label="Lý do báo cáo">
          {REASONS.map(([value, text]) => (
            <button key={value} type="button" className="gcd-chip" aria-pressed={reason === value} onClick={() => setReason(reason === value ? null : value)}>{text}</button>
          ))}
        </div>
        <label className="gcd-check">
          <input type="checkbox" checked={block} onChange={(event) => setBlock(event.target.checked)} />
          <span>Chặn người này<small className="gcd-small">Hai bạn sẽ không vào chung phòng được nữa.</small></span>
        </label>
        {failed && <p className="gc-notice" role="alert">Chưa gửi được. Bạn kiểm tra mạng rồi thử lại.</p>}
        <button type="button" className="gc-primary" disabled={busy || (!reason && !block)} onClick={() => void send()}>Gửi</button>
        <button type="button" onClick={onClose}>Đóng</button>
      </div>
    </div>
  );
};
