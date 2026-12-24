"use client";

import {
  GHEPCHU_ERRORS, GHEPCHU_RULES, VOCAB_TOPIC_LABELS, applyHint, filled, filledSlots, hintTarget, initBoard, isFull, keepCorrect, letterAt, place, unplace,
  type GhepChuBoard, type GhepChuPuzzle, type Outcome, type SoundEvent,
} from "@ielts/shared";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { GameApiError, checkWord, revealWord, takeWordHint } from "../../../lib/games/client";
import { playSound, preloadSounds } from "../../../lib/sound";
import { speak } from "../../../lib/speak";
import { Confetti } from "../../practice/confetti";
import { Mascot } from "../../practice/mascot";
import type { RoundApi } from "../round-runner";
import { EndScreen } from "./end-screen";
import { Garden } from "./garden";
import { HintSheet } from "./hint-sheet";

const SOUNDS: readonly SoundEvent[] = ["tap", "correct", "wrong", "levelPass", "perfect"];
const POS_TEXT: Record<string, string> = { n: "danh từ", v: "động từ", adj: "tính từ", adv: "trạng từ" };

type Status = "playing" | "busy" | "wrong" | "right" | "shown";

/** Everything about the word on screen. */
type Turn = { index: number; board: GhepChuBoard; status: Status; attempts: number; wrong: number; hintsUsed: number; example: boolean };

const startTurn = (puzzle: GhepChuPuzzle, index: number): Turn => ({ index, board: initBoard(puzzle), status: "playing", attempts: 0, wrong: 0, hintsUsed: 0, example: false });

type PlayScreenProps = RoundApi & {
  isReview: boolean;
  onExit: () => void;
  onReview: (roundId: string) => void;
  onNewRound: () => void;
};

export const PlayScreen = ({ round, finish, isReview, onExit, onReview, onNewRound }: PlayScreenProps) => {
  const puzzles = round.game === "ghepchu" ? round.puzzles : [];
  const [turn, setTurn] = useState<Turn | null>(puzzles[0] ? startTurn(puzzles[0], 0) : null);
  const [hints, setHints] = useState(round.game === "ghepchu" ? round.hints : 0);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [streak, setStreak] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /** A request that did not get through; sending it again is safe. */
  const [retry, setRetry] = useState<{ send: () => void } | null>(null);
  const [dead, setDead] = useState(false);

  useEffect(() => preloadSounds(SOUNDS), []);

  const puzzle = turn ? puzzles[turn.index] : undefined;

  /** Runs one request, keeping the board when the network fails. */
  const send = useCallback((request: () => Promise<void>): void => {
    const attempt = (): void => {
      setRetry(null);
      setTurn((t) => t && { ...t, status: "busy" });
      request().catch((error: unknown) => {
        const status = error instanceof GameApiError ? error.status : 0;
        const code = error instanceof GameApiError ? error.code : undefined;
        if (code === GHEPCHU_ERRORS.noHints) {
          setHints(0);
          setSheet(true);
        } else if (code === GHEPCHU_ERRORS.wordLimit) {
          setTurn((t) => t && { ...t, hintsUsed: GHEPCHU_RULES.hintPerWord });
        } else if (status === 409 || status === 404) {
          setDead(true);
        } else {
          setRetry({ send: attempt });
        }
        setTurn((t) => t && { ...t, status: "playing" });
      });
    };
    attempt();
  }, []);

  const check = (current: Turn, board: GhepChuBoard, word: GhepChuPuzzle): void => {
    const attempt = current.attempts + 1;
    send(async () => {
      const result = await checkWord(round.roundId, current.index, filled(board), attempt);
      setHints(result.hints);
      setStreak(result.streak);
      if (result.added > 0) setToast(`+${result.added} 💡 chuỗi ${result.streak}`);
      if (result.correct) {
        playSound("correct");
        speak(word.word);
        setOutcomes((list) => [...list, current.wrong > 0 || current.hintsUsed > 0 ? "helped" : "clean"]);
      } else {
        playSound("wrong");
      }
      setTurn((t) => t && { ...t, board, attempts: attempt, wrong: result.wrongCount, status: result.correct ? "right" : "wrong" });
    });
  };

  const put = (tile: number): void => {
    // While a request waits to be resent the board must stay as it was sent.
    if (!turn || !puzzle || turn.status !== "playing" || retry) return;
    const board = place(turn.board, tile);
    if (board === turn.board) return;
    playSound("tap");
    setToast(null);
    setTurn({ ...turn, board });
    if (isFull(board)) check(turn, board, puzzle);
  };

  const hint = (): void => {
    if (!turn || !puzzle) return;
    if (hints < 1) return setSheet(true);
    const current = turn;
    send(async () => {
      const result = await takeWordHint(round.roundId, { index: current.index, filled: filledSlots(current.board), use: current.hintsUsed + 1 });
      const board = applyHint(current.board, result, puzzle.word);
      playSound("tap");
      setHints(result.hints);
      setTurn((t) => t && { ...t, board, hintsUsed: result.used, status: "playing" });
      if (isFull(board)) check({ ...current, hintsUsed: result.used }, board, puzzle);
    });
  };

  const reveal = (): void => {
    if (!turn) return;
    const { index } = turn;
    send(async () => {
      await revealWord(round.roundId, index);
      setOutcomes((list) => [...list, "revealed"]);
      setStreak(0);
      setTurn((t) => t && { ...t, status: "shown" });
    });
  };

  const next = (): void => {
    if (!turn) return;
    const following = puzzles[turn.index + 1];
    setToast(null);
    if (following) return setTurn(startTurn(following, turn.index + 1));
    playSound("levelPass");
    setTurn({ ...turn, status: "busy" });
    void finish({}, (result) => (
      <EndScreen result={result} puzzles={puzzles} isReview={isReview} onExit={onExit} onReview={() => onReview(result.roundId)} onNewRound={onNewRound} />
    ));
  };

  // Typing on a computer: letters take a tile, Backspace gives the last one back.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (!turn || turn.status !== "playing" || retry || sheet || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Backspace") {
        const last = turn.board.placed.reduce<number>((found, tile, i) => (tile !== null && !turn.board.locked[i] ? i : found), -1);
        if (last >= 0) setTurn({ ...turn, board: unplace(turn.board, last) });
        return;
      }
      const tile = turn.board.tiles.findIndex((letter, t) => letter === event.key.toLowerCase() && !turn.board.placed.includes(t));
      if (tile >= 0) put(tile);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!turn || !puzzle) return null;
  const { board, status } = turn;
  const over = status === "right" || status === "shown";
  const noHintLeft = turn.hintsUsed >= puzzle.maxHints || hintTarget(puzzle.word, puzzle.slots, filledSlots(board)) === null;
  const nextBlank = status === "playing" ? board.slots.findIndex((shown, i) => shown === null && board.placed[i] === null) : -1;
  const slotState = (position: number): string => {
    if (status === "right") return "right";
    if (board.slots[position] !== null || board.locked[position]) return "fixed";
    const letter = letterAt(board, position);
    if (status === "wrong" && letter !== puzzle.word.charAt(position)) return "wrong";
    return letter ? "full" : "empty";
  };

  return (
    <div className="gc gc-play">
      {status === "right" && <Confetti key={turn.index} />}
      <div className="gc-column">
        <div className="gc-hud">
          <button type="button" className="gc-pill gc-close" onClick={onExit} aria-label="Thoát ván">✕</button>
          <div className="gc-bar" role="progressbar" aria-label="Số từ đã xong" aria-valuemin={0} aria-valuemax={puzzles.length} aria-valuenow={outcomes.length}>
            <i style={{ transform: `scaleX(${outcomes.length / puzzles.length})` }} />
          </div>
          <span className="gc-pill" aria-label={`Chuỗi đúng ngay ${streak}`}>🔥 {streak}</span>
          <button type="button" className="gc-pill" onClick={() => setSheet(true)} aria-label="Kho gợi ý">💡 {hints}</button>
        </div>
        <div className="gc-scene">
          <div className="gc-hill" aria-hidden="true" />
          {toast && <p className="gc-toast" role="status">{toast}</p>}
          <div className="gc-stage">
            <div className="gc-board">
              <p className="gc-kind" aria-live="polite">{[VOCAB_TOPIC_LABELS[puzzle.topic], POS_TEXT[puzzle.pos], `${puzzle.length} chữ cái`].filter(Boolean).join(" · ")}</p>
              <div className="gc-slots" data-shake={status === "wrong"} style={{ "--n": puzzle.length } as CSSProperties}>
                {board.slots.map((_, i) => {
                  const letter = status === "shown" ? puzzle.word.charAt(i) : letterAt(board, i);
                  return (
                    <button
                      key={`${turn.index}-${i}`}
                      type="button"
                      className="gc-slot"
                      data-state={slotState(i)}
                      data-next={i === nextBlank}
                      disabled={status !== "playing" || retry !== null || board.slots[i] !== null || board.locked[i]}
                      aria-label={letter ? `Chữ ${letter}` : `Ô trống ${i + 1}`}
                      onClick={() => setTurn({ ...turn, board: unplace(board, i) })}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
              {!dead && !over && status !== "wrong" && (
                  <div className="gc-tray">
                    {board.tiles.map((letter, t) => (
                      <button key={`${turn.index}-${t}`} type="button" className="gc-tile" disabled={board.placed.includes(t) || status !== "playing" || retry !== null} onClick={() => put(t)}>
                        {letter}
                      </button>
                    ))}
                  </div>
              )}
            </div>
            <Garden outcomes={outcomes} total={puzzles.length} current={turn.index} />
          </div>
          <div className="gc-speak">
            <Mascot mood={status === "right" ? "cheer" : status === "wrong" || status === "shown" ? "sad" : "happy"} size={56} />
            <div className="gc-bubble" aria-live="polite">
              <b>{puzzle.meaningVi}</b>
              {turn.example && !over && <p>{puzzle.exampleEn.replace(new RegExp(puzzle.word, "gi"), "_____")}</p>}
            </div>
          </div>
        </div>
        <div className="gc-deck">
          {dead ? (
            <>
              <p className="gc-msg" role="alert">Ván này không còn chơi tiếp được.</p>
              <button type="button" className="gc-primary" onClick={onExit}>Về bản đồ</button>
            </>
          ) : over ? (
            <>
              <div className="gc-answer">
                <div><b>{puzzle.word}</b><p>{puzzle.exampleEn}</p></div>
                <button type="button" onClick={() => speak(puzzle.word, true)} aria-label="Nghe lại">🔊</button>
              </div>
              <button type="button" className="gc-primary" autoFocus onClick={next}>{turn.index + 1 < puzzles.length ? "Trồng cây tiếp theo" : "Xem khu vườn"}</button>
            </>
          ) : status === "wrong" ? (
            <>
              <p className="gc-msg" role="alert">Chưa đúng. Ô đỏ đang sai chữ.</p>
              <button type="button" className="gc-primary" autoFocus onClick={() => setTurn({ ...turn, board: keepCorrect(board, puzzle.word), status: "playing" })}>Giữ chữ đúng, thử lại</button>
              {turn.wrong >= GHEPCHU_RULES.revealAfterWrong && retry === null && <button type="button" onClick={reveal}>Xem đáp án (từ này không có XP)</button>}
            </>
          ) : (
            <>
              {retry && (
                <div className="gc-msg" role="alert">
                  <p>Mất kết nối.</p>
                  <button type="button" className="gc-primary" onClick={retry.send}>Thử lại</button>
                </div>
              )}
              <div className="gc-tools">
                <button type="button" onClick={() => speak(puzzle.word, true)}>🔊 Nghe<small>Miễn phí</small></button>
                <button type="button" onClick={() => setTurn({ ...turn, example: true })}>📖 Câu ví dụ<small>Miễn phí</small></button>
                {hints < 1 ? (
                  <button type="button" className="gc-hint" onClick={() => setSheet(true)}>💡 Hết gợi ý<small>Cách lấy thêm</small></button>
                ) : (
                  <button type="button" className="gc-hint" onClick={hint} disabled={noHintLeft || status !== "playing" || retry !== null}>
                    💡 Mở 1 chữ<small>{noHintLeft ? "Phần còn lại tự ghép" : `Còn ${puzzle.maxHints - turn.hintsUsed} lần`}</small>
                  </button>
                )}
              </div>
              {turn.wrong >= GHEPCHU_RULES.revealAfterWrong && status === "playing" && retry === null && <button type="button" onClick={reveal}>Xem đáp án (từ này không có XP)</button>}
            </>
          )}
        </div>
      </div>
      {sheet && <HintSheet hints={hints} onClose={() => setSheet(false)} />}
    </div>
  );
};
