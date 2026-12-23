"use client";

import { clueFor, snapSelection, wordSearchStars, type SoundEvent, type WordSearchRound } from "@ielts/shared";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import {
  cellAt, formatClock, initialSearch, isComplete, isDrag, pressCell, releasePress, sameCell, selectLine, spell, takeHint,
  type Cell, type Press,
} from "../../lib/games/wordsearch-state";
import { playSound, preloadSounds } from "../../lib/sound";
import { speak } from "../../lib/speak";
import { Mascot } from "../practice/mascot";
import type { RoundApi } from "./round-runner";
import { WordSearchResult } from "./wordsearch-screens";
import "./wordsearch.css";

/** Lets the last word light up before the result is sent. */
const FINISH_AFTER_MS = 1400;
const HOP_STEP_MS = 45;
const FOUND_COLORS = 8;
const SOUNDS: readonly SoundEvent[] = ["tap", "correct", "wrong", "levelPass", "perfect"];
const ARROWS: Record<string, Cell> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const EMPTY: WordSearchRound = { level: "easy", size: 0, cells: [], words: [], entries: [] };

type Note = { kind: "idle" } | { kind: "found"; word: string } | { kind: "miss"; text: string } | { kind: "hint"; word: string };
type Gesture = { pointer: number; x: number; y: number; press: Press };

const Capsule = ({ from, to, color }: { from: Cell; to: Cell; color: string }) => (
  <line x1={from[1] + 0.5} y1={from[0] + 0.5} x2={to[1] + 0.5} y2={to[0] + 0.5} stroke={color} strokeWidth=".82" strokeLinecap="round" />
);

export const WordSearchGame = ({ round, finish, onExit }: RoundApi & { onExit: () => void }) => {
  const grid = round.game === "wordsearch" ? round.grid : EMPTY;
  const [search, setSearch] = useState(initialSearch);
  const [note, setNote] = useState<Note>({ kind: "idle" });
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [press, setPress] = useState<Press | null>(null);
  const [focus, setFocus] = useState<Cell>([0, 0]);
  const [seconds, setSeconds] = useState(0);
  const gesture = useRef<Gesture | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const sent = useRef(false);
  const done = isComplete(search, grid);

  useEffect(() => preloadSounds(SOUNDS), []);

  useEffect(() => {
    if (done) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [done]);

  // Read when the result is drawn, so the timer below does not restart.
  const summary = useRef({ search, seconds });
  summary.current = { search, seconds };

  useEffect(() => {
    if (!done || sent.current) return;
    const timer = window.setTimeout(() => {
      sent.current = true;
      const end = summary.current;
      playSound(wordSearchStars(end.search.helped.length) === 3 ? "perfect" : "levelPass");
      void finish({ foundWords: end.search.found.map((f) => f.word) }, (result, onAgain) => (
        <WordSearchResult level={grid.level} entries={grid.entries} helped={end.search.helped} seconds={end.seconds} result={result} onAgain={onAgain} onExit={onExit} />
      ));
    }, FINISH_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [done, finish, grid, onExit]);

  const cellElement = useCallback((cell: Cell) => field.current?.querySelector<HTMLButtonElement>(`[data-cell="${cell.join()}"]`), []);
  /** Adds an animation class, restarting it when the cell already has it. React leaves these classes alone. */
  const animate = useCallback((cell: Cell, className: string, delayMs = 0): void => {
    const element = cellElement(cell);
    if (!element) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.style.animationDelay = `${delayMs}ms`;
    element.classList.add(className);
  }, [cellElement]);
  const stopAnimations = (): void => {
    field.current?.querySelectorAll(".ws-hint, .ws-hop").forEach((element) => element.classList.remove("ws-hint", "ws-hop"));
  };

  const submit = useCallback((from: Cell, to: Cell): void => {
    const picked = selectLine(search, grid, from, to);
    setAnchor(null);
    if (picked.outcome === "none") return;
    if (picked.outcome === "miss") {
      setNote({ kind: "miss", text: picked.text });
      playSound("wrong");
      return;
    }
    const word = picked.word as string;
    setNote({ kind: "found", word });
    speak(word);
    if (picked.outcome === "again") return;
    setSearch(picked.state);
    stopAnimations();
    picked.cells.forEach((cell, i) => animate(cell, "ws-hop", i * HOP_STEP_MS));
    playSound("correct");
  }, [search, grid, animate]);

  const hold = (cell: Cell): void => {
    setAnchor(cell);
    playSound("tap");
  };

  const locate = (event: PointerEvent): { cell: Cell; boardSize: number } | null => {
    const box = field.current?.getBoundingClientRect();
    if (!box) return null;
    return { cell: cellAt(event.clientX - box.left, event.clientY - box.top, box.width, grid.size), boardSize: box.width };
  };

  const onDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (done || gesture.current || event.button !== 0) return;
    const here = locate(event);
    if (!here) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const next = pressCell(here.cell);
    gesture.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, press: next };
    setPress(next);
  };

  const track = (event: PointerEvent): Press | null => {
    const current = gesture.current;
    if (!current || current.pointer !== event.pointerId) return null;
    const here = locate(event);
    if (!here) return null;
    const moved = current.press.moved || isDrag(event.clientX - current.x, event.clientY - current.y, here.boardSize / grid.size);
    current.press = { down: current.press.down, at: here.cell, moved };
    return current.press;
  };

  const onMove = (event: PointerEvent): void => {
    const next = track(event);
    if (!next) return;
    if (next.moved) setAnchor(null);
    setPress(next);
  };

  const onUp = (event: PointerEvent): void => {
    const last = track(event);
    if (!last) return;
    gesture.current = null;
    setPress(null);
    setFocus(last.moved ? last.at : last.down);
    const release = releasePress(last, anchor);
    if (release.kind === "anchor") return hold(release.cell);
    if (release.kind === "clear") return setAnchor(null);
    submit(release.from, release.to);
  };

  const onCancel = (): void => {
    gesture.current = null;
    setPress(null);
    setAnchor(null);
  };

  /** Keyboard and screen readers only: pointers are handled above, and their clicks carry a count. */
  const onCellClick = (cell: Cell, clicks: number): void => {
    if (clicks !== 0 || done) return;
    if (!anchor) return hold(cell);
    if (sameCell(anchor, cell)) return setAnchor(null);
    submit(anchor, cell);
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape") return setAnchor(null);
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const clamp = (v: number): number => Math.max(0, Math.min(grid.size - 1, v));
    const next: Cell = [clamp(focus[0] + step[0]), clamp(focus[1] + step[1])];
    setFocus(next);
    cellElement(next)?.focus();
  };

  const askHint = (): void => {
    const { state, entry } = takeHint(search, grid);
    if (!entry) return;
    setSearch(state);
    animate([entry.row, entry.col], "ws-hint");
    setNote({ kind: "hint", word: entry.word });
    playSound("tap");
  };

  // The line under the finger, or from a held letter to the keyboard cursor.
  let preview: Cell[] | null = null;
  if (press?.moved) preview = snapSelection(press.down, press.at, grid.size);
  else if (anchor) preview = snapSelection(anchor, press ? press.down : anchor, grid.size);
  else if (press) preview = [press.down];

  const keys = (cells: Cell[]): Set<string> => new Set(cells.map((c) => c.join()));
  const lit = keys(preview ?? []);
  const found = keys(search.found.flatMap((f) => snapSelection(f.from, f.to, grid.size)));

  const entryOf = (word: string) => grid.entries.find((e) => e.word === word);

  const strip = () => {
    if (preview) return <span className="ws-live" lang="en">{spell(grid.cells, preview)}</span>;
    const entry = note.kind === "found" || note.kind === "hint" ? entryOf(note.word) : undefined;
    if (note.kind === "miss") return <b>{`“${note.text}” không có trong danh sách. Thử lại nhé.`}</b>;
    if (note.kind === "hint" && entry) {
      return <div><b>{`Tìm chữ “${entry.word.charAt(0).toUpperCase()}” đang nhấp nháy`}</b><small>Từ có nghĩa: {entry.meaningVi}</small></div>;
    }
    return (
      <>
        <Mascot mood={entry ? "cheer" : "happy"} size={52} />
        {entry ? (
          <div><b lang="en">{entry.word}</b> · {entry.meaningVi}<small lang="en">{entry.exampleEn}</small></div>
        ) : (
          <div><b>Kéo ngón tay qua các chữ cái</b><small>hoặc chạm chữ đầu rồi chạm chữ cuối</small></div>
        )}
      </>
    );
  };

  /** Spoken in place of the blanks, which a screen reader cannot read usefully. */
  const clueLabel = (word: string): string => {
    const extra = grid.level === "easy" ? `, từ ${word}` : grid.level === "mid" ? `, chữ đầu ${word.charAt(0)}` : "";
    return `Nghĩa: ${entryOf(word)?.meaningVi ?? ""}, ${word.length} chữ cái${extra}`;
  };

  const total = grid.words.length;
  return (
    <div className="ws">
      <div className="ws-top">
        <button type="button" className="ws-icon" aria-label="Thoát ván" onClick={onExit}>✕</button>
        <div className="ws-bar" role="progressbar" aria-label="Từ đã tìm" aria-valuemin={0} aria-valuemax={total} aria-valuenow={search.found.length}>
          <i style={{ transform: `scaleX(${total ? search.found.length / total : 0})` }} />
        </div>
        <span className="ws-num">{search.found.length}/{total}</span>
        <span className="ws-num" role="timer">{formatClock(seconds)}</span>
      </div>
      <div className="ws-strip" aria-live="polite">{strip()}</div>
      <div className="ws-board" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel}>
        <div className="ws-field" ref={field}>
          <svg viewBox={`0 0 ${grid.size || 1} ${grid.size || 1}`} aria-hidden="true">
            {search.found.map((f, i) => <Capsule key={f.word} from={f.from} to={f.to} color={`var(--c${i % FOUND_COLORS})`} />)}
            {preview && <Capsule from={preview[0] as Cell} to={preview[preview.length - 1] as Cell} color="var(--sun)" />}
          </svg>
          <div className="ws-grid" role="grid" aria-label="Bảng chữ cái, dùng phím mũi tên để di chuyển, Enter để chọn chữ đầu và chữ cuối" style={{ "--n": grid.size } as CSSProperties} onKeyDown={onKey}>
            {grid.cells.map((row, r) => (
              <div key={r} className="ws-row" role="row">
                {row.map((letter, c) => (
                  <button
                    key={c}
                    type="button"
                    role="gridcell"
                    className="ws-cell"
                    data-cell={`${r},${c}`}
                    data-on={lit.has(`${r},${c}`)}
                    data-done={found.has(`${r},${c}`)}
                    aria-selected={anchor !== null && sameCell(anchor, [r, c])}
                    tabIndex={sameCell(focus, [r, c]) ? 0 : -1}
                    onFocus={() => setFocus([r, c])}
                    onClick={(event) => onCellClick([r, c], event.detail)}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <ul className="ws-clues">
        {grid.entries.map((e) => {
          const at = search.found.findIndex((f) => f.word === e.word);
          const got = at >= 0;
          return (
            <li key={e.word}>
              <button
                type="button"
                className={got ? "ws-clue ws-got" : "ws-clue"}
                style={got ? ({ "--c": `var(--c${at % FOUND_COLORS})` } as CSSProperties) : undefined}
                aria-label={got ? `Đã tìm thấy ${e.word}, nghe phát âm` : clueLabel(e.word)}
                onClick={() => {
                  if (!got) return;
                  setNote({ kind: "found", word: e.word });
                  speak(e.word, true);
                }}
              >
                <span className="ws-vi">{e.meaningVi}</span>
                <span className="ws-en">{got ? `${e.word} 🔊` : clueFor(grid.level, e.word)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="ws-tools">
        <button type="button" onClick={askHint}>💡 Gợi ý một từ</button>
      </div>
    </div>
  );
};
