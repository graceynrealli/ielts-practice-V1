"use client";

import {
  GHEPCHU_DUEL_RULES as RULES, VOCAB_TOPIC_LABELS, boardFor, filled, filledSlots, isFull, letterAt, place, secondsLeft, unplace,
  type DuelSession, type DuelSessionReply, type DuelView, type GhepChuBoard, type SoundEvent,
} from "@ielts/shared";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { avatarText, roomSeats } from "../../../../lib/games/duel-client";
import { builtWord, ghepChuAckText, hintButton, hintProblem } from "../../../../lib/games/duel-match";
import { playSound, preloadSounds } from "../../../../lib/sound";
import { Confetti } from "../../../practice/confetti";
import { Mascot } from "../../../practice/mascot";
import { LostOverlay } from "../../duel/lost-overlay";
import { Reveal } from "./reveal";
import { LOST_NOTE } from "./lost-note";
import { useNow } from "../../duel/use-now";

const SOUNDS: readonly SoundEvent[] = ["tap", "correct", "wrong"];
const POS_TEXT: Record<string, string> = { n: "danh từ", v: "động từ", adj: "tính từ", adv: "trạng từ" };
const HURRY_SECONDS = 5;

type Match = NonNullable<DuelView["match"]>;
type PlayProps = {
  view: DuelView;
  session: DuelSession;
  clockOffset: number;
  online: boolean;
  onExit: () => void;
  /** A dialog over the game. It has to be inside .gc, which covers everything outside it. */
  dialog: ReactNode;
};

/** One word of the match (mock screens 4 to 6). Keyed by match and word, so nothing carries over to the next one. */
export const Play = ({ view, session, clockOffset, online, onExit, dialog }: PlayProps) => {
  const now = useNow();
  const match = view.match as Match;
  const puzzle = match.puzzle!;
  const { me, other } = roomSeats(view);
  const [typed, setTyped] = useState<GhepChuBoard>();
  const [problem, setProblem] = useState<string | null>(null);
  /** A submit or hint is on its way. */
  const [busy, setBusy] = useState(false);

  const board = boardFor(puzzle, match.openedHints, typed);
  const own = match.yourResult;
  const revealed = match.phase === "reveal" ? match.reveal : null;
  const left = revealed ? 0 : secondsLeft(match.deadlineAt, clockOffset, now);
  const open = !revealed && !own && left > 0;
  const editable = open && online && !busy;
  const hint = hintButton({ hintsLeft: me?.hintsLeft ?? 0, opened: match.openedHints.length, maxHints: puzzle.maxHints });
  const submitted = own ? builtWord(puzzle.slots, own.letters) : null;
  const nextBlank = editable ? board.slots.findIndex((shown, i) => shown === null && board.placed[i] === null) : -1;

  useEffect(() => preloadSounds(SOUNDS), []);
  useEffect(() => {
    if (own) playSound(own.correct ? "correct" : "wrong");
    // Only the moment the answer arrives, not every new state that repeats it.
  }, [own !== null]);

  const act = async (request: () => Promise<DuelSessionReply>, say = ghepChuAckText): Promise<void> => {
    setBusy(true);
    setProblem(null);
    setProblem(say(await request()));
    setBusy(false);
  };

  const put = (tile: number): void => {
    const next = place(board, tile);
    if (!editable || next === board) return;
    playSound("tap");
    setProblem(null);
    setTyped(next);
  };

  const submit = (): void => {
    if (editable && isFull(board)) void act(() => session.submit(filled(board)));
  };

  const askHint = (): void => {
    const asked = { opened: match.openedHints.length, maxHints: puzzle.maxHints };
    void act(() => session.hint(filledSlots(board)), (reply) => hintProblem(reply, asked));
  };

  // Typing on a computer: letters take a tile, Backspace gives the last one back, Enter submits.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (!editable || dialog || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Enter") {
        // Enter on a focused button already presses it.
        if (!(event.target instanceof HTMLButtonElement)) submit();
        return;
      }
      if (event.key === "Backspace") {
        const last = board.placed.reduce<number>((found, tile, i) => (tile !== null && !board.locked[i] ? i : found), -1);
        if (last >= 0) setTyped(unplace(board, last));
        return;
      }
      const tile = board.tiles.findIndex((letter, t) => letter === event.key.toLowerCase() && !board.placed.includes(t));
      if (tile >= 0) put(tile);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const letterOf = (position: number): string =>
    revealed ? revealed.word.charAt(position) : submitted ? (submitted[position] ?? "") : letterAt(board, position);
  const slotState = (position: number): string => {
    if (revealed) return "right";
    if (board.slots[position] !== null) return "fixed";
    if (own) return own.correct ? "right" : "wrong";
    if (board.locked[position]) return "fixed";
    return letterAt(board, position) ? "full" : "empty";
  };

  return (
    <div className="gc gc-play gcd-play">
      {revealed?.answers.find((a) => a.seat === view.you)?.correct && <Confetti />}
      <div className="gc-column">
        <div className="gc-hud">
          <button type="button" className="gc-pill gc-close" onClick={onExit} aria-label="Rời trận">✕</button>
          <div className="gc-bar gcd-time" data-hurry={!revealed && left <= HURRY_SECONDS} role="progressbar" aria-label="Thời gian còn lại" aria-valuemin={0} aria-valuemax={RULES.roundMs / 1000} aria-valuenow={left}>
            <i style={{ transform: `scaleX(${Math.min(1, left / (RULES.roundMs / 1000))})` }} />
          </div>
          <span className="gc-pill gcd-seconds">⏱ {left}</span>
        </div>
        <div className="gcd-scores">
          <span className="gcd-side">
            <span className="gcd-avatar" data-me="true" aria-hidden="true">B</span>
            <span>Bạn<small>{own ? "✓ Đã nộp" : revealed ? "" : "Đang ghép"}</small></span>
            <b aria-label={`Điểm của bạn: ${me?.score ?? 0}`}>{me?.score ?? 0}</b>
          </span>
          <span className="gcd-round">Từ {match.roundIndex + 1}/{match.total}</span>
          <span className="gcd-side gcd-other">
            <b aria-label={`Điểm của bạn kia: ${other?.score ?? 0}`}>{other?.score ?? 0}</b>
            <span>{other?.nickname}<small>{revealed ? "" : other?.submitted ? "✓ Đã nộp" : "Đang ghép"}</small></span>
            <span className="gcd-avatar" data-me="false" aria-hidden="true">{other ? avatarText(other.nickname) : "?"}</span>
          </span>
        </div>
        <div className="gc-scene">
          <div className="gc-hill" aria-hidden="true" />
          <div className="gc-stage">
            {!online && <p className="gc-notice" role="alert">Mất kết nối. Đang nối lại… Đồng hồ vẫn chạy.</p>}
            <LostOverlay view={view} clockOffset={clockOffset} note={LOST_NOTE} />
            <div className="gc-board">
              <p className="gc-kind">{[VOCAB_TOPIC_LABELS[puzzle.topic], POS_TEXT[puzzle.pos], `${puzzle.length} chữ cái`].filter(Boolean).join(" · ")}</p>
              <div className="gc-slots" style={{ "--n": puzzle.length } as CSSProperties}>
                {board.slots.map((shown, i) => {
                  const letter = letterOf(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      className="gc-slot"
                      data-state={slotState(i)}
                      data-next={i === nextBlank}
                      disabled={!editable || shown !== null || board.locked[i]}
                      aria-label={letter ? `Chữ ${letter}` : `Ô trống ${i + 1}`}
                      onClick={() => setTyped(unplace(board, i))}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
              {!revealed && !own && (
                <div className="gc-tray">
                  {board.tiles.map((letter, t) => (
                    <button key={t} type="button" className="gc-tile" disabled={!editable || board.placed.includes(t)} onClick={() => put(t)}>{letter}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="gc-speak">
            <Mascot mood={own ? (own.correct ? "cheer" : "sad") : "happy"} size={56} />
            <div className="gc-bubble"><b>{puzzle.meaningVi}</b></div>
          </div>
        </div>
        <div className="gc-deck">
          {problem && !own && !revealed && <p className="gc-msg" role="alert">{problem}</p>}
          {revealed ? (
            <Reveal view={view} clockOffset={clockOffset} />
          ) : own ? (
            <div className="gc-msg" role="status">
              <p className="gcd-verdict" data-correct={own.correct}>{own.correct ? "✓ Bạn ghép đúng!" : "✕ Chưa đúng."}</p>
              <p>{other?.submitted ? "Đang mở đáp án…" : "Chờ bạn kia nộp…"}</p>
            </div>
          ) : (
            <>
              <div className="gcd-actions">
                <button type="button" className="gc-primary" disabled={!editable || !isFull(board)} onClick={submit}>
                  {left === 0 ? "Hết giờ" : isFull(board) ? "Nộp" : "Điền đủ ô rồi nộp"}
                </button>
                <div className="gc-tools">
                  <button type="button" className="gc-hint" disabled={!editable || hint.disabled} onClick={askHint}>
                    💡 Mở 1 chữ<small>{hint.note}</small>
                  </button>
                </div>
              </div>
              <p className="gc-note gcd-center gcd-once">Mỗi từ chỉ nộp 1 lần.</p>
            </>
          )}
        </div>
      </div>
      {dialog}
    </div>
  );
};
