"use client";

import { secondsLeft, type DuelView } from "@ielts/shared";
import { roomSeats } from "../../../../lib/games/duel-client";
import { useNow } from "./use-now";

/**
 * The opponent's connection dropped (mock screen 7). A strip rather than a cover: the match goes on and so does the
 * player's turn.
 */
export const LostOverlay = ({ view, clockOffset }: { view: DuelView; clockOffset: number }) => {
  const now = useNow();
  const { other } = roomSeats(view);
  if (!other || other.connected || !other.graceEndsAt) return null;
  return (
    <div className="gcd-lost" role="status">
      <b>Bạn kia mất kết nối. Giữ chỗ {secondsLeft(other.graceEndsAt, clockOffset, now)} giây.</b>
      <span>Quá giờ thì bạn thắng. Trận được huỷ nếu chưa ai nộp từ nào hoặc do máy chủ gặp lỗi.</span>
    </div>
  );
};
