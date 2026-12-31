"use client";

import type { DuelRoomView, DuelSession, SoundEvent } from "@ielts/shared";
import { useEffect, useState, type ReactNode } from "react";
import { duelAckText, roomSeats } from "../../../lib/games/duel-client";
import { duelOutcome, opponentGone, xpText } from "../../../lib/games/duel-match";
import { playSound, preloadSounds } from "../../../lib/sound";
import { refreshActivity } from "../../../lib/use-activity";
import { Confetti } from "../../practice/confetti";
import { Mascot } from "../../practice/mascot";
import { BonusLine } from "../bonus-line";
import { DUEL_INFO } from "./info";
import { ReportSheet } from "./report-sheet";
import { AppLink } from "../../app-link";

const SOUNDS: readonly SoundEvent[] = ["levelPass"];

type ResultShellProps = {
  view: DuelRoomView;
  session: DuelSession<DuelRoomView>;
  online: boolean;
  onLeave: () => void;
  onWaitingRoom: () => void;
  /** How this game breaks a level score, said when both have the same. */
  tieDetail?: string;
  /** The game's own review of the match. */
  children?: ReactNode;
};

/** The end of a match (mock screen 8). Key it by match, so a rematch starts afresh. */
export const ResultShell = ({ view, session, online, onLeave, onWaitingRoom, tieDetail = "", children }: ResultShellProps) => {
  const match = view.match!;
  const result = match.result!;
  const cancelled = match.status === "cancelled";
  const { me, other } = roomSeats(view);
  const gone = opponentGone(view);
  const outcome = duelOutcome(view, tieDetail);
  /** The view does not echo our own request back, so it is remembered here. */
  const [asked, setAsked] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState<"sent" | "blocked" | null>(null);
  const won = !cancelled && result.winnerSeat === view.you;

  // The server sends a cap of 0 until it has written the XP; only then are the totals worth reloading (AC29).
  const xpWritten = !cancelled && result.dailyCap > 0;
  useEffect(() => {
    if (xpWritten) refreshActivity();
  }, [xpWritten]);
  useEffect(() => preloadSounds(SOUNDS), []);
  useEffect(() => {
    if (won) playSound("levelPass");
  }, [won]);

  const rematch = async (): Promise<void> => {
    setProblem(null);
    setAsked(true);
    const reply = await session.rematch();
    if (reply.ok) return;
    setAsked(false);
    setProblem(reply.code === "NOT_READY" ? "Chưa đấu lại được. Bạn kia không còn sẵn sàng." : duelAckText(reply));
  };

  return (
    <div className="gc">
      {won && <Confetti />}
      <div className="gc-column gc-center gcd-result">
        {!online && <p className="gc-notice" role="alert">Mất kết nối. Đang nối lại…</p>}
        <Mascot mood={outcome.mood} size={104} />
        <h1 className="gcd-outcome">{outcome.title}</h1>
        {outcome.detail && <p>{outcome.detail}</p>}
        <div className="gc-card">
          {!cancelled && (
            <p className="gcd-final">
              <span>Bạn <b>{me?.score ?? 0}</b></span>
              <span><b>{other?.score ?? 0}</b> {other?.nickname}</span>
            </p>
          )}
          <p>{xpText(result, me?.score ?? 0, cancelled)}</p>
          {!cancelled && <BonusLine xpBonus={result.xpBonus} />}
        </div>
        {problem && <p className="gc-notice" role="alert">{problem}</p>}
        {gone ? (
          <>
            <p>Bạn kia đã rời phòng.</p>
            <button type="button" className="gc-primary" onClick={onWaitingRoom}>Về phòng chờ, mời bạn khác</button>
          </>
        ) : reported !== "blocked" && (
          <>
            {!asked && other?.connected && other.ready && <p role="status">{other.nickname} muốn đấu lại!</p>}
            <button type="button" className="gc-primary" disabled={!online || asked || !other?.connected} onClick={() => void rematch()}>
              {asked ? "Đã mời đấu lại" : "Đấu lại"}
            </button>
            {asked && <p role="status">Chờ bạn kia bấm Đấu lại.</p>}
            {other && !other.connected && <p role="status">Bạn kia đang mất kết nối.</p>}
          </>
        )}
        <button type="button" onClick={onLeave}>Tạo hoặc vào phòng khác</button>
        {children}
        {reported ? (
          <p role="status">{reported === "blocked" ? "Đã chặn. Hai bạn sẽ không gặp lại nhau." : "Đã gửi báo cáo. Cảm ơn bạn."}</p>
        ) : (
          <button type="button" className="gcd-quiet" onClick={() => setReporting(true)}>Báo cáo hoặc chặn</button>
        )}
        <AppLink className="gcd-back" href={DUEL_INFO[view.game].exitPath}>Về {DUEL_INFO[view.game].name}</AppLink>
      </div>
      {reporting && (
        <ReportSheet
          matchId={match.matchId}
          nickname={other?.nickname ?? "bạn kia"}
          onClose={() => setReporting(false)}
          onSent={(blocked) => {
            setReporting(false);
            setReported(blocked ? "blocked" : "sent");
          }}
        />
      )}
    </div>
  );
};
