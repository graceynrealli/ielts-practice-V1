"use client";

import type { GameKind, RoundCreated, RoundResult } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Confetti } from "../practice/confetti";
import { startErrorText, startRound, completeRound, GameApiError } from "../../lib/games/client";
import "./games.css";

export type RoundApi = {
  round: RoundCreated;
  /** Tell the server the ván is over; the game passes what it measured. */
  finish: (result: Record<string, unknown>) => Promise<void>;
  /** Drop this ván and deal a new one. */
  restart: () => void;
};

/** For a game whose ván must survive a reload. */
export type RoundResume = {
  restore: () => { round: RoundCreated; startedAt: number } | null;
  begin: (round: RoundCreated, startedAt: number) => void;
  clear: () => void;
};

type Phase = { kind: "loading" } | { kind: "error"; text: string } | { kind: "playing"; round: RoundCreated; key: number } | { kind: "result"; result: RoundResult };

/** Loads a ván, lets the game render it, then shows the result with "Ván mới" (new words each time). */
export const RoundRunner = ({ game, title, render, resume }: { game: GameKind; title: string; render: (api: RoundApi) => ReactNode; resume?: RoundResume }) => {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const startedAt = useRef(0);
  const counter = useRef(0);

  const load = useCallback(async () => {
    setPhase({ kind: "loading" });
    try {
      const kept = resume?.restore();
      const round = kept?.round ?? (await startRound(game));
      startedAt.current = kept?.startedAt ?? Date.now();
      if (!kept) resume?.begin(round, startedAt.current);
      counter.current += 1;
      setPhase({ kind: "playing", round, key: counter.current });
    } catch (error) {
      setPhase({ kind: "error", text: startErrorText(error) });
    }
  }, [game, resume]);

  useEffect(() => {
    void load();
  }, [load]);

  const finish = useCallback(async (result: Record<string, unknown>): Promise<void> => {
    if (phase.kind !== "playing") return;
    try {
      const done = await completeRound(phase.round.roundId, { ...result, durationMs: Date.now() - startedAt.current });
      resume?.clear();
      setPhase({ kind: "result", result: done });
    } catch (error) {
      // A ván the server rejects would only fail again, so do not bring it back.
      if (error instanceof GameApiError && (error.status === 400 || error.status === 404)) resume?.clear();
      setPhase({ kind: "error", text: "Không gửi được kết quả. Kiểm tra mạng rồi thử lại." });
    }
  }, [phase, resume]);

  const restart = useCallback((): void => {
    resume?.clear();
    void load();
  }, [load, resume]);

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
          <button type="button" className="gm-btn" onClick={() => void load()}>Thử lại</button>
        </div>
      )}
      {phase.kind === "playing" && <div key={phase.key}>{render({ round: phase.round, finish, restart })}</div>}
      {phase.kind === "result" && <ResultView result={phase.result} onAgain={() => void load()} />}
    </section>
  );
};

const ResultView = ({ result, onAgain }: { result: RoundResult; onAgain: () => void }) => {
  const percent = Math.min(100, Math.round((result.dailyXpToday / result.dailyCap) * 100));
  return (
    <div className="gm-result">
      {result.completed && !result.reason && <Confetti />}
      <h2>{result.completed ? "Hoàn thành! 🎉" : result.reason ? "Chưa xong, thử lại nhé" : "Xong ván! 👏"}</h2>
      <p>{result.wordsDone}/{result.wordsTotal} từ</p>
      <div className="gm-xp">+{result.xpAwarded} XP</div>
      {result.reason === "too_fast" && <p>Ván này quá nhanh nên chưa được tính XP.</p>}
      {result.xpEarned > result.xpAwarded && !result.reason && <p>Hôm nay bạn đã đạt trần XP từ game, vẫn chơi tiếp được.</p>}
      <div className="gm-bar" role="progressbar" aria-valuemin={0} aria-valuemax={result.dailyCap} aria-valuenow={result.dailyXpToday} aria-label="XP game hôm nay">
        <span style={{ width: `${percent}%` }} />
      </div>
      <p>{result.dailyXpToday}/{result.dailyCap} XP game hôm nay</p>
      {result.missed && result.missed.length > 0 && (
        <div>
          <h3>Ôn lại các từ chưa giải</h3>
          <ul className="gm-missed">
            {result.missed.map((m) => (
              <li key={m.word}><strong lang="en">{m.word}</strong>: {m.meaningVi}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="gm-actions">
        <button type="button" className="gm-btn" onClick={onAgain}>Ván mới (từ khác)</button>
        <a className="gm-btn gm-btn-alt" href="/games">Về danh sách game</a>
      </div>
    </div>
  );
};
