"use client";

import { snapSelection, type SoundEvent } from "@ielts/shared";
import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cellAt, isDrag, pressCell, releasePress, sameCell, type Cell, type Press } from "../../lib/games/wordsearch-state";
import { playSound } from "../../lib/sound";

/** The Tìm từ letter board and its ways of picking a line (drag, two taps, keyboard), for the solo game and the duel. */

const ARROWS: Record<string, Cell> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
/** What the board plays when its first letter is held; the screen preloads it. */
const HOLD_SOUND: SoundEvent = "tap";

type Gesture = { pointer: number; x: number; y: number; press: Press };
/** A found word drawn on the board. */
export type BoardLine = { from: Cell; to: Cell; color: string };

const Capsule = ({ from, to, color }: BoardLine) => (
  <line x1={from[1] + 0.5} y1={from[0] + 0.5} x2={to[1] + 0.5} y2={to[0] + 0.5} stroke={color} strokeWidth=".82" strokeLinecap="round" />
);

export const useWordSearchBoard = ({ size, disabled, onSelect }: { size: number; disabled: boolean; onSelect: (from: Cell, to: Cell) => void }) => {
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [press, setPress] = useState<Press | null>(null);
  const [focus, setFocus] = useState<Cell>([0, 0]);
  const gesture = useRef<Gesture | null>(null);
  const field = useRef<HTMLDivElement>(null);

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

  const submit = (from: Cell, to: Cell): void => {
    setAnchor(null);
    onSelect(from, to);
  };

  const hold = (cell: Cell): void => {
    setAnchor(cell);
    playSound(HOLD_SOUND);
  };

  const locate = (event: PointerEvent): { cell: Cell; boardSize: number } | null => {
    const box = field.current?.getBoundingClientRect();
    if (!box) return null;
    return { cell: cellAt(event.clientX - box.left, event.clientY - box.top, box.width, size), boardSize: box.width };
  };

  const onDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (disabled || gesture.current || event.button !== 0) return;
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
    const moved = current.press.moved || isDrag(event.clientX - current.x, event.clientY - current.y, here.boardSize / size);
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
    if (clicks !== 0 || disabled) return;
    if (!anchor) return hold(cell);
    if (sameCell(anchor, cell)) return setAnchor(null);
    submit(anchor, cell);
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape") return setAnchor(null);
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const clamp = (v: number): number => Math.max(0, Math.min(size - 1, v));
    const next: Cell = [clamp(focus[0] + step[0]), clamp(focus[1] + step[1])];
    setFocus(next);
    cellElement(next)?.focus();
  };

  // The line under the finger, or from a held letter to the keyboard cursor.
  let preview: Cell[] | null = null;
  if (press?.moved) preview = snapSelection(press.down, press.at, size);
  else if (anchor) preview = snapSelection(anchor, press ? press.down : anchor, size);
  else if (press) preview = [press.down];

  return {
    size, field, anchor, focus, setFocus, preview, animate, stopAnimations, onCellClick, onKey,
    pointer: { onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onCancel },
  };
};

type BoardProps = {
  board: ReturnType<typeof useWordSearchBoard>;
  cells: string[][];
  lines: readonly BoardLine[];
  /** The colour of the line being picked. */
  previewColor?: string;
};

export const WordSearchBoard = ({ board, cells, lines, previewColor = "var(--sun)" }: BoardProps) => {
  const { preview } = board;
  const keys = (list: Cell[]): Set<string> => new Set(list.map((c) => c.join()));
  const lit = keys(preview ?? []);
  const done = keys(lines.flatMap((line) => snapSelection(line.from, line.to, board.size)));
  return (
    <div className="ws-board" {...board.pointer}>
      <div className="ws-field" ref={board.field}>
        <svg viewBox={`0 0 ${board.size || 1} ${board.size || 1}`} aria-hidden="true">
          {lines.map((line, i) => <Capsule key={i} {...line} />)}
          {preview && <Capsule from={preview[0] as Cell} to={preview[preview.length - 1] as Cell} color={previewColor} />}
        </svg>
        <div className="ws-grid" role="grid" aria-label="Bảng chữ cái, dùng phím mũi tên để di chuyển, Enter để chọn chữ đầu và chữ cuối" style={{ "--n": board.size } as CSSProperties} onKeyDown={board.onKey}>
          {cells.map((row, r) => (
            <div key={r} className="ws-row" role="row">
              {row.map((letter, c) => (
                <button
                  key={c}
                  type="button"
                  role="gridcell"
                  className="ws-cell"
                  data-cell={`${r},${c}`}
                  data-on={lit.has(`${r},${c}`)}
                  data-done={done.has(`${r},${c}`)}
                  aria-selected={board.anchor !== null && sameCell(board.anchor, [r, c])}
                  tabIndex={sameCell(board.focus, [r, c]) ? 0 : -1}
                  onFocus={() => board.setFocus([r, c])}
                  onClick={(event) => board.onCellClick([r, c], event.detail)}
                >
                  {letter}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
