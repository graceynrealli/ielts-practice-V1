"use client";

import {
  DEFAULT_MEMORY_STYLE, MEMORY_RULES, comboEvent, initialMemoryGame, memoryEvent, memoryReducer, memoryStage,
  type MemoryAction, type MemoryEvent, type MemoryGameState, type SoundEvent,
} from "@ielts/shared";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { readVibration, vibrate } from "../../lib/haptics";
import { playSound, preloadSounds } from "../../lib/sound";
import { Mascot, type MascotMood } from "../practice/mascot";
import { DuelEntry } from "./duel/entry";
import { MemoryBack, MemoryBoard } from "./memory-board";
import { MemoryResult, MemorySheet } from "./memory-screens";
import type { RoundApi } from "./round-runner";

const TICK_MS = 100;
/** Lets the last animation play before the result is sent. */
const FINISH_AFTER_MS = 900;
const SOUNDS: readonly SoundEvent[] = ["tap", "correct", "wrong", "combo5", "levelPass", "perfect"];

const soundFor = (event: MemoryEvent, state: MemoryGameState): SoundEvent => {
  if (event === "flip") return "tap";
  if (event === "match") return comboEvent(state.streak) ?? "correct";
  if (event === "miss") return "wrong";
  return "levelPass";
};

const buddy = (s: MemoryGameState): { mood: MascotMood; text: string } => {
  if (s.phase === "peek") return { mood: "happy", text: "Nhớ vị trí nhé!" };
  if (s.phase === "miss") return { mood: "sad", text: "Chưa khớp, nhớ chỗ nhé." };
  if (s.streak >= 3) return { mood: "cheer", text: `Đúng ${s.streak} cặp liền!` };
  if (s.streak > 0) return { mood: "cheer", text: "Đúng rồi!" };
  return { mood: "happy", text: "Lật hai thẻ: một từ, một nghĩa." };
};

export const MemoryGame = ({ round, finish }: RoundApi) => {
  const [state, setState] = useState(() => initialMemoryGame(round.game === "memory" ? round.boards : []));
  const current = useRef(state);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const sent = useRef(false);

  // Sound and vibration start inside the tap itself: mobile browsers block them otherwise.
  const apply = useCallback((action: MemoryAction): void => {
    const prev = current.current;
    const next = memoryReducer(prev, action);
    if (next === prev) return;
    current.current = next;
    setState(next);
    const event = memoryEvent(prev, next);
    if (!event) return;
    playSound(soundFor(event, next));
    if (event !== "flip") vibrate(event === "miss" ? "miss" : event === "match" ? "match" : "win", navigator, readVibration(window.localStorage));
  }, []);

  useEffect(() => preloadSounds(SOUNDS), []);

  useEffect(() => {
    if (!started || paused) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      apply({ type: "tick", ms: now - last });
      last = now;
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [started, paused, apply]);

  // Before "Bắt đầu" there is nothing to pause.
  useEffect(() => {
    if (!started) return;
    const onHide = (): void => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [started]);

  const over = state.phase === "over";
  useEffect(() => {
    if (!over || sent.current) return;
    const timer = window.setTimeout(() => {
      sent.current = true;
      const end = current.current;
      void finish({ pairs: end.matched.length, moves: end.moves }, (result, onAgain) => <MemoryResult state={end} result={result} onAgain={onAgain} />);
    }, FINISH_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [over, finish]);

  const style = round.game === "memory" ? round.style : DEFAULT_MEMORY_STYLE;
  const cards = state.boards[state.board] ?? [];
  const { cols } = memoryStage(state.board);
  const { mood, text } = buddy(state);
  const seconds = Math.ceil(state.timeMs / 1000);
  const banner = state.phase === "cleared" ? `Sạch bàn! +${MEMORY_RULES.boardBonus}` : started && state.phase === "peek" ? String(Math.ceil(state.phaseMs / 1000)) : null;

  return (
    <div className="mm">
      <div className="mm-hud">
        <a className="mm-icon" href="/games" aria-label="Đóng game">✕</a>
        <div className="mm-time" data-warn={state.timeMs <= MEMORY_RULES.warnMs} role="timer" aria-label={`Còn ${seconds} giây`}>
          <i style={{ transform: `scaleX(${state.timeMs / MEMORY_RULES.durationMs})` }} />
          <b>{seconds}</b>
        </div>
        <strong className="mm-score">{state.score}</strong>
        <button type="button" className="mm-icon" aria-label="Tạm dừng" disabled={!started || over} onClick={() => setPaused(true)}>❚❚</button>
      </div>
      <div className="mm-buddy">
        <Mascot mood={mood} size={60} />
        <p aria-live="polite">{text}</p>
        {state.streak > 1 && <span key={state.streak} className="mm-combo">x{state.streak}</span>}
      </div>
      <div key={state.board} className="mm-stage">
        <MemoryBoard
          style={style}
          cards={started ? cards : []}
          cols={cols}
          renderCard={(card, i) => {
            const matched = state.matched.includes(card.wordId);
            const up = matched || state.phase === "peek" || state.open.includes(card.cardId);
            return (
              <div key={card.cardId} className="mm-cell" style={{ "--i": i } as CSSProperties}>
                <button
                  type="button"
                  className="mm-card"
                  data-up={up}
                  data-matched={matched}
                  data-miss={state.phase === "miss" && state.open.includes(card.cardId)}
                  aria-label={matched ? `${card.text}, đã ghép` : up ? card.text : `Thẻ úp số ${i + 1}`}
                  onClick={() => apply({ type: "flip", cardId: card.cardId })}
                >
                  <span className="mm-in">
                    <MemoryBack style={style} />
                    <span className={`mm-face mm-front mm-${card.side}`} lang={card.side === "word" ? "en" : "vi"}>{card.text}</span>
                  </span>
                </button>
              </div>
            );
          }}
        />
      </div>
      <p className="mm-foot"><span>Bàn {state.board + 1}</span><span>Đã ghép {state.matched.length} cặp</span></p>
      {banner && <div className="mm-banner"><span>{banner}</span></div>}
      {!started && (
        <MemorySheet mood="cheer" title="Lật thẻ">
          <p>Nhìn thật nhanh, rồi lật từng đôi: một từ tiếng Anh, một nghĩa tiếng Việt.</p>
          <button type="button" className="mm-btn" onClick={() => { playSound("tap"); setStarted(true); }}>Bắt đầu</button>
          <DuelEntry game="memory" />
        </MemorySheet>
      )}
      {paused && !over && (
        <MemorySheet mood="happy" title="Tạm dừng">
          <button type="button" className="mm-btn" onClick={() => setPaused(false)}>Chơi tiếp</button>
          <a className="mm-btn mm-btn-alt" href="/games">Thoát ván</a>
        </MemorySheet>
      )}
    </div>
  );
};
