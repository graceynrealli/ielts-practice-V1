"use client";

import { BAN_CHU, BAN_CHU_TEXT, banChuInDanger, banChuRecord, isPermanentSendError, type BanChuRound, type BanChuState } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { preloadSounds } from "../../../lib/sound";
import { banChuStartError, completeBanChu, startBanChu } from "../../../lib/games/ban-chu-client";
import { refreshActivity } from "../../../lib/use-activity";
import { Mascot, type MascotMood } from "../../practice/mascot";
import { Court } from "./court";
import { EndScreen, ErrorScreen, Sheet, StartScreen, type Saving } from "./screens";
import { useBanChu, type BanChuView } from "./use-ban-chu";
import "./ban-chu.css";

const moodOf = ({ state, missed }: BanChuView): MascotMood => {
  if (banChuInDanger(state)) return "time";
  if (missed) return "sad";
  return state.combo ? "cheer" : "happy";
};

// Storage can be blocked (private windows): the ván still ends, only the record is not kept.
const readRecord = (): string | null => {
  try { return window.localStorage.getItem(BAN_CHU.recordKey); } catch { return null; }
};
const keepRecord = (best: number): void => {
  try { window.localStorage.setItem(BAN_CHU.recordKey, String(best)); } catch { /* not kept */ }
};

const Play = ({ round, onAgain }: { round: BanChuRound; onAgain: () => void }) => {
  const { view, fire, swap, pause, resume, quit } = useBanChu(round.words);
  const { state, message, missed, heartLost } = view;
  const [leaving, setLeaving] = useState(false);
  const [saving, setSaving] = useState<Saving>({ kind: "sending" });
  const [record, setRecord] = useState<ReturnType<typeof banChuRecord>>();
  const sent = useRef(false);
  const playing = state.phase === "playing";

  const send = useCallback(async (end: BanChuState): Promise<void> => {
    setSaving({ kind: "sending" });
    try {
      setSaving({ kind: "saved", result: await completeBanChu(round.roundId, end.correctWordIds, end.seenWordIds) });
      refreshActivity();
    } catch (error) {
      // Sending the same ván twice is safe: the API counts it once.
      setSaving(isPermanentSendError(error) ? { kind: "failed" } : { kind: "failed", retry: () => void send(end) });
    }
  }, [round.roundId]);

  useEffect(() => {
    if (state.phase !== "over" || sent.current) return;
    sent.current = true;
    const next = banChuRecord(readRecord(), state.score);
    if (next.isNew) keepRecord(next.best);
    setRecord(next);
    void send(state);
  }, [state, send]);

  // Leaving the tab or the window pauses (AC43).
  useEffect(() => {
    const onHide = (): void => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", pause);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", pause);
    };
  }, [pause]);

  if (state.phase === "over") return <EndScreen state={state} saving={saving} record={record} onAgain={onAgain} />;

  const lost = BAN_CHU_TEXT.heartLost(state.lives);
  return (
    <>
      <div className="bc-hud">
        <button type="button" className="bc-icon" aria-label="Thoát" onClick={() => { pause(); setLeaving(true); }}>✕</button>
        <button type="button" className="bc-icon" aria-label="Tạm dừng" onClick={pause}>❚❚</button>
        <strong className="bc-score">{state.score}{state.combo > 1 && <span className="bc-combo">x{state.combo}</span>}</strong>
        <span className="bc-hearts" role="img" aria-label={`Còn ${state.lives} tim`}>
          {Array.from({ length: BAN_CHU.lives }, (_, i) => <i key={i} data-lost={i >= state.lives}>♥</i>)}
        </span>
      </div>
      {/* Paused: the board and the ammunition are covered, so there is no extra thinking time (AC37). */}
      <div className="bc-play" data-hidden={!playing}>
        <Court view={view} onFire={fire} onSwap={swap} onPause={pause} />
        <div className="bc-buddy">
          <Mascot mood={moodOf(view)} size={52} />
          <p aria-live="polite" data-tone={missed ? "bad" : "good"}>{message}</p>
        </div>
      </div>
      {heartLost && (
        <div className="bc-lost" role="status">
          <Mascot mood="sad" size={72} />
          <strong>{lost.title}</strong>
          <span>{lost.cheer}</span>
        </div>
      )}
      {!playing && (
        <Sheet mood="happy" title={leaving ? "Kết thúc ván?" : "Tạm dừng"}>
          {leaving && <p>{BAN_CHU_TEXT.quitAsk}</p>}
          <button type="button" className="bc-btn" autoFocus onClick={() => { setLeaving(false); resume(); }}>{leaving ? "Ở lại" : "Tiếp tục"}</button>
          {leaving
            ? <button type="button" className="bc-btn bc-btn-alt" onClick={quit}>Kết thúc</button>
            : <button type="button" className="bc-btn bc-btn-alt" onClick={() => setLeaving(true)}>Thoát</button>}
        </Sheet>
      )}
    </>
  );
};

type Phase = { kind: "start"; busy: boolean } | { kind: "error"; text: string; retry: boolean } | { kind: "playing"; round: BanChuRound };

export const BanChuGame = () => {
  const [phase, setPhase] = useState<Phase>({ kind: "start", busy: false });
  const root = useRef<HTMLDivElement>(null);
  const dealing = useRef(false);

  // The game covers the page, so the header and footer behind it must not take focus.
  useEffect(() => {
    const hidden: HTMLElement[] = [];
    for (let node: HTMLElement | null = root.current; node && node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement?.children ?? []) {
        if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true;
          hidden.push(sibling);
        }
      }
    }
    return () => hidden.forEach((element) => { element.inert = false; });
  }, []);

  const start = useCallback(async (): Promise<void> => {
    if (dealing.current) return;
    dealing.current = true;
    preloadSounds(["correct", "wrong", "combo5", "levelPass", "levelFail"]);
    setPhase({ kind: "start", busy: true });
    try {
      setPhase({ kind: "playing", round: await startBanChu() });
    } catch (error) {
      setPhase({ kind: "error", ...banChuStartError(error) });
    } finally {
      dealing.current = false;
    }
  }, []);

  return (
    <div ref={root} className="bc">
      {phase.kind === "start" && <StartScreen busy={phase.busy} onStart={() => void start()} />}
      {phase.kind === "error" && <ErrorScreen text={phase.text} onRetry={phase.retry ? () => void start() : undefined} />}
      {phase.kind === "playing" && <Play key={phase.round.roundId} round={phase.round} onAgain={() => void start().then(() => undefined)} />}
    </div>
  );
};
