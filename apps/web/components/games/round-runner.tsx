"use client";

import { isPermanentSendError, roundDurationMs, type GameKind, type RoundCreated, type RoundResult } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { refreshActivity } from "../../lib/use-activity";
import { Confetti } from "../practice/confetti";
import { BonusLine } from "./bonus-line";
import { GameApiError, startErrorText, startRound, completeRound, type RoundOptions } from "../../lib/games/client";
import "./games.css";
import { AppLink } from "../app-link";

export type RoundApi = {
  round: RoundCreated;
  /** A game with a start screen calls this when play really begins, so the duration leaves the wait out. */
  begin: () => void;
  /** Tell the server the ván is over; the game passes what it measured. */
  finish: (result: Record<string, unknown>, renderResult?: ResultRenderer) => Promise<void>;
};

/** A game that draws its own result screen. */
export type ResultRenderer = (result: RoundResult, onAgain: () => void) => ReactNode;

type Phase = { kind: "loading" } | { kind: "error"; text: string; retry?: () => void; label?: string } | { kind: "playing"; round: RoundCreated; key: number } | { kind: "result"; result: RoundResult; renderResult?: ResultRenderer | undefined };

export type RunnerStatus = { kind: "loading" } | { kind: "error"; text: string; label: string; onAction: () => void };

type RoundRunnerProps = {
  game: GameKind;
  title: string;
  render: (api: RoundApi) => ReactNode;
  /** Sent when dealing; keep the object stable, a new one deals a new ván. */
  options?: RoundOptions;
  /** A game with its own full screen draws loading and errors too; the shared frame is then left out. */
  renderStatus?: (status: RunnerStatus) => ReactNode;
  /** The API has too few words for these options (409). */
  onNoWords?: () => void;
};

/** Loads a ván, lets the game render it, then shows the result with "Ván mới" (new words each time). */
export const RoundRunner = ({ game, title, render, options, renderStatus, onNoWords }: RoundRunnerProps) => {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const startedAt = useRef(0);
  const counter = useRef(0);

  const load = useCallback(async () => {
    setPhase({ kind: "loading" });
    try {
      const round = await startRound(game, options);
      startedAt.current = Date.now();
      counter.current += 1;
      setPhase({ kind: "playing", round, key: counter.current });
    } catch (error) {
      if (onNoWords && error instanceof GameApiError && error.status === 409) return onNoWords();
      setPhase({ kind: "error", text: startErrorText(error) });
    }
  }, [game, options, onNoWords]);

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
        refreshActivity(); // the header total includes this ván now (AC29)
      } catch (error) {
        setPhase(isPermanentSendError(error)
          ? { kind: "error", text: "Ván này không gửi được nên không tính XP.", label: "Chơi ván mới" }
          : { kind: "error", text: "Không gửi được kết quả. Kiểm tra mạng rồi thử lại.", retry: () => void send() });
      }
    };
    await send();
  }, [phase]);

  const begin = useCallback((): void => { startedAt.current = Date.now(); }, []);

  const playing = phase.kind === "playing" && <div key={phase.key}>{render({ round: phase.round, begin, finish })}</div>;
  const result = phase.kind === "result" && (phase.renderResult
    ? phase.renderResult(phase.result, () => void load())
    : <ResultView result={phase.result} onAgain={() => void load()} />);
  const status: RunnerStatus | null = phase.kind === "loading" ? { kind: "loading" }
    : phase.kind === "error" ? { kind: "error", text: phase.text, label: phase.label ?? "Thử lại", onAction: phase.retry ?? (() => void load()) }
    : null;

  if (renderStatus) return <>{status && renderStatus(status)}{playing}{result}</>;

  return (
    <section className="gm" aria-live="polite">
      <div className="gm-top">
        <h1>{title}</h1>
        <AppLink className="gm-chip" href="/games">Đóng</AppLink>
      </div>
      {status?.kind === "loading" && <p>Đang chia từ…</p>}
      {status?.kind === "error" && (
        <div className="gm-actions">
          <p>{status.text}</p>
          <button type="button" className="gm-btn" onClick={status.onAction}>{status.label}</button>
        </div>
      )}
      {playing}
      {result}
    </section>
  );
};

const ResultView = ({ result, onAgain }: { result: RoundResult; onAgain: () => void }) => {
  // The admin may set the cap to 0.
  const percent = result.dailyCap > 0 ? Math.min(100, Math.round((result.dailyXpToday / result.dailyCap) * 100)) : 0;
  return (
    <div className="gm-result">
      {result.completed && !result.reason && <Confetti />}
      <h2>{result.completed ? "Hoàn thành! 🎉" : "Chưa xong, thử lại nhé"}</h2>
      <p>{result.wordsDone}/{result.wordsTotal} từ</p>
      <div className="gm-xp">+{result.xpAwarded} XP</div>
      <BonusLine xpBonus={result.xpBonus} />
      {result.reason === "too_fast" && <p>Ván này quá nhanh nên chưa được tính XP.</p>}
      {result.xpEarned > result.xpAwarded && result.completed && !result.reason && <p>Hôm nay bạn đã đạt trần XP từ game, vẫn chơi tiếp được.</p>}
      <div className="gm-bar" role="progressbar" aria-valuemin={0} aria-valuemax={result.dailyCap} aria-valuenow={result.dailyXpToday} aria-label="XP game hôm nay">
        <span style={{ width: `${percent}%` }} />
      </div>
      <p>{result.dailyXpToday}/{result.dailyCap} XP game hôm nay</p>
      <div className="gm-actions">
        <button type="button" className="gm-btn" onClick={onAgain}>Ván mới (từ khác)</button>
        <AppLink className="gm-btn gm-btn-alt" href="/games">Về danh sách game</AppLink>
      </div>
    </div>
  );
};
