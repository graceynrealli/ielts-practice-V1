"use client";

import type { DuelSession, DuelView, SoundEvent } from "@ielts/shared";
import { useEffect, useState } from "react";
import { duelAckText, roomSeats } from "../../../../lib/games/duel-client";
import { announceXp, opponentGone, resultText, xpText } from "../../../../lib/games/duel-match";
import { playSound, preloadSounds } from "../../../../lib/sound";
import { speak } from "../../../../lib/speak";
import { Confetti } from "../../../practice/confetti";
import { Mascot } from "../../../practice/mascot";
import { ReportSheet } from "./report-sheet";

const SOUNDS: readonly SoundEvent[] = ["levelPass"];

type Match = NonNullable<DuelView["match"]>;
type ResultProps = { view: DuelView; session: DuelSession; online: boolean; onLeave: () => void; onWaitingRoom: () => void };

/** The end of a match (mock screen 8). Keyed by match, so a rematch starts afresh. */
export const Result = ({ view, session, online, onLeave, onWaitingRoom }: ResultProps) => {
  const match = view.match as Match;
  const result = match.result!;
  const cancelled = match.status === "cancelled";
  const { me, other } = roomSeats(view);
  const gone = opponentGone(view);
  const outcome = resultText(view);
  const otherSeat = view.you === 0 ? 1 : 0;
  /** The server does not say who asked for a rematch, so only our own request is shown. */
  const [asked, setAsked] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState<"sent" | "blocked" | null>(null);
  const won = !cancelled && result.winnerSeat === view.you;

  useEffect(() => preloadSounds(SOUNDS), []);
  useEffect(() => {
    if (won) playSound("levelPass");
  }, [won]);
  // The XP arrives a moment after the result itself.
  useEffect(() => announceXp(result, window), [result.xpAwarded]);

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
        </div>
        {problem && <p className="gc-notice" role="alert">{problem}</p>}
        {gone ? (
          <>
            <p>Bạn kia đã rời phòng.</p>
            <button type="button" className="gc-primary" onClick={onWaitingRoom}>Về phòng chờ, mời bạn khác</button>
          </>
        ) : reported !== "blocked" && (
          <>
            <button type="button" className="gc-primary" disabled={!online || asked || !other?.connected} onClick={() => void rematch()}>
              {asked ? "Đã mời đấu lại" : "Đấu lại"}
            </button>
            {asked && <p role="status">Chờ bạn kia bấm Đấu lại.</p>}
            {other && !other.connected && <p role="status">Bạn kia đang mất kết nối.</p>}
          </>
        )}
        <button type="button" onClick={onLeave}>Tạo hoặc vào phòng khác</button>
        {result.words.length > 0 && (
          <ul className="gc-list" aria-label="Các từ trong trận">
            {result.words.map((word, i) => (
              <li key={i}>
                <span>
                  {word.word}
                  <small>{word.meaningVi}</small>
                  <small>
                    <span className="gcd-tick" data-on={word.correct[view.you]}>Bạn {word.correct[view.you] ? "✓" : "✕"}</span>
                    <span className="gcd-tick" data-on={word.correct[otherSeat]}>Bạn kia {word.correct[otherSeat] ? "✓" : "✕"}</span>
                  </small>
                </span>
                <button type="button" onClick={() => speak(word.word, true)} aria-label={`Nghe ${word.word}`}>🔊</button>
              </li>
            ))}
          </ul>
        )}
        {reported ? (
          <p role="status">{reported === "blocked" ? "Đã chặn. Hai bạn sẽ không gặp lại nhau." : "Đã gửi báo cáo. Cảm ơn bạn."}</p>
        ) : (
          <button type="button" className="gcd-quiet" onClick={() => setReporting(true)}>Báo cáo hoặc chặn</button>
        )}
        <a className="gcd-back" href="/games/ghepchu">Về Ghép chữ</a>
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
