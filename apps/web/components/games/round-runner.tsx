"use client";

import { isPermanentSendError, roundDurationMs, type GameKind, type RoundCreated, type RoundResult } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Confetti } from "../practice/confetti";
import { startErrorText, startRound, completeRound } from "../../lib/games/client";
import "./games.css";

export type RoundApi = {
  round: RoundCreated;
  /** Tell the server the ván is over; the game passes what it measured. */
  finish: (result: Record<string, unknown>, renderResult?: ResultRenderer) => Promise<void>;
};

/** A game that draws its own result screen. */
export type ResultRenderer = (result: RoundResult, onAgain: () => void) => ReactNode;

type Phase = { kind: "loading" } | { kind: "error"; text: string; retry?: () => void; label?: string } | { kind: "playing"; round: RoundCreated; key: number } | { kind: "result"; result: RoundResult; renderResult?: ResultRenderer | undefined };

/** Loads a ván, lets the game render it, then shows the result with "Ván mới" (new words each time). */
export const RoundRunner = ({ game, title, render }: { game: GameKind; title: string; render: (api: RoundApi) => ReactNode }) => {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const startedAt = useRef(0);
  const counter = useRef(0);

  const load = useCallback(async () => {
    setPhase({ kind: "loading" });
    try {
      const round = await startRound(game);
      startedAt.current = Date.now();
      counter.current += 1;
      setPhase({ kind: "playing", round, key: counter.current });
    } catch (error) {
      setPhase({ kind: "error", text: startErrorText(error) });
    }
  }, [game]);

  useEffect(() => {
    void load();
  }, [load]);

  const finish = useCallback(async (result: Record<string, unknown>, renderResult?: ResultRenderer): Promise<void> => {
    if (phase.kind !== "playing") return;
    const { roundId } = phase.round;
    const body = { ...result, durationMs: roundDurationMs(startedAt.current, Date.now()) };
    // Sending twice is safe (the API counts a ván once), so a failed send is retried as is.
    const send = async (): Promise<void> => {
      try {
        const done = await completeRound(roundId, body);
        setPhase({ kind: "result", result: done, renderResult });
      } catch (error) {
        setPhase(isPermanentSendError(error)
          ? { kind: "error", text: "Ván này không gửi được nên không tính XP.", label: "Chơi ván mới" }
          : { kind: "error", text: "Không gửi được kết quả. Kiểm tra mạng rồi thử lại.", retry: () => void send() });
      }
    };
    await send();
  }, [phase]);

  return (
    <section className="gm" aria-live="polite">
      <div className="gm-top">
        <h1>{title}</h1>
        <a className="gm-chip" href="/games">Đóng</a>
      </div>
      {phase.kind === "loading" && <p>Đang chia từ…</p>}
      {phase.kind === "error" && (
        <div className="gm-actions">
          <p>{phase.text}</p>
          <button type="button" className="gm-btn" onClick={phase.retry ?? (() => void load())}>{phase.label ?? "Thử lại"}</button>
        </div>
      )}
      {phase.kind === "playing" && <div key={phase.key}>{render({ round: phase.round, finish })}</div>}
      {phase.kind === "result" && (phase.renderResult
        ? phase.renderResult(phase.result, () => void load())
        : <ResultView result={phase.result} onAgain={() => void load()} />)}
    </section>
  );
};

const ResultView = ({ result, onAgain }: { result: RoundResult; onAgain: () => void }) => {
  const percent = Math.min(100, Math.round((result.dailyXpToday / result.dailyCap) * 100));
  return (
    <div className="gm-result">
      {result.completed && !result.reason && <Confetti />}
      <h2>{result.completed ? "Hoàn thành! 🎉" : "Chưa xong, thử lại nhé"}</h2>
      <p>{result.wordsDone}/{result.wordsTotal} từ</p>
      <div className="gm-xp">+{result.xpAwarded} XP</div>
      {result.reason === "too_fast" && <p>Ván này quá nhanh nên chưa được tính XP.</p>}
      {result.xpEarned > result.xpAwarded && result.completed && !result.reason && <p>Hôm nay bạn đã đạt trần XP từ game, vẫn chơi tiếp được.</p>}
      <div className="gm-bar" role="progressbar" aria-valuemin={0} aria-valuemax={result.dailyCap} aria-valuenow={result.dailyXpToday} aria-label="XP game hôm nay">
        <span style={{ width: `${percent}%` }} />
      </div>
      <p>{result.dailyXpToday}/{result.dailyCap} XP game hôm nay</p>
      <div className="gm-actions">
        <button type="button" className="gm-btn" onClick={onAgain}>Ván mới (từ khác)</button>
        <a className="gm-btn gm-btn-alt" href="/games">Về danh sách game</a>
      </div>
    </div>
  );
};
