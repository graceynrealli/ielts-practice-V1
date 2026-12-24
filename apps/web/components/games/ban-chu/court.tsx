"use client";

import {
  BAN_CHU, BAN_CHU_COLORS, BAN_CHU_ROCK, aimDots, aimFromPoint, aimKey, banChuInDanger, boardOffset, bubbleFontSize, cellCenter, courtScale, squeezeToBubble, traceShot,
  type BanChuBubble, type Point,
} from "@ielts/shared";
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { BanChuView } from "./use-ban-chu";

const { court, bubble: size } = BAN_CHU;
const HEIGHT = court.bottom - court.top;
const STRAIGHT_UP = 90;

const place = ({ x, y }: Point): CSSProperties => ({ left: x, top: y - court.top });

const Bubble = memo(({ bubble, x, y, scale, ring }: { bubble: BanChuBubble; x: number; y: number; scale: number; ring?: boolean }) => {
  const look = bubble.word ? BAN_CHU_COLORS[bubble.color] : undefined;
  const { bg, edge, fg } = look ?? BAN_CHU_ROCK;
  const word = bubble.word?.word ?? "";
  const fontSize = bubbleFontSize(word, scale);
  const label = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = label.current;
    if (element) element.style.transform = `scaleX(${squeezeToBubble(element.offsetWidth, size.textWidth)})`;
  }, [word, fontSize]);
  return (
    <span className="bc-bubble" data-ring={ring} style={{ ...place({ x, y }), background: bg, borderColor: edge, color: fg, fontSize }}>
      {look && <i aria-hidden="true">{look.symbol}</i>}
      <span ref={label} className="bc-word">{word}</span>
    </span>
  );
});
Bubble.displayName = "Bubble";

type CourtProps = { view: BanChuView; onFire: (angle: number) => void; onSwap: () => void; onPause: () => void };

/** The playing field, laid out in court units and scaled evenly so angles match on every screen (AC34). */
export const Court = ({ view, onFire, onSwap, onPause }: CourtProps) => {
  const { state, ball, fx, answerId, heartLost } = view;
  const stage = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [angle, setAngle] = useState<number | null>(STRAIGHT_UP);
  const held = useRef(false);
  const playing = state.phase === "playing";

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const fit = (): void => setScale(Math.min(courtScale(element.clientWidth, element.clientHeight), court.maxCssWidth / court.width));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const aimAt = useCallback((event: PointerEvent): number | null => {
    const box = field.current?.getBoundingClientRect();
    if (!box) return null;
    const k = court.width / box.width;
    const next = aimFromPoint({ x: (event.clientX - box.left) * k, y: (event.clientY - box.top) * k + court.top });
    setAngle(next);
    return next;
  }, []);

  useEffect(() => {
    if (!playing) return;
    const onKey = (event: KeyboardEvent): void => {
      // Browser shortcuts stay with the browser.
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const onButton = event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement;
      // A focused button keeps its own Space and Enter.
      if (onButton && (event.key === " " || event.key === "Enter")) return;
      const command = aimKey(event.key, event.shiftKey, angle ?? STRAIGHT_UP);
      if (!command) return;
      event.preventDefault();
      // A held key fires and swaps once.
      if (event.repeat && command.type !== "aim") return;
      if (command.type === "aim") setAngle(command.angle);
      else if (command.type === "fire") onFire(angle ?? STRAIGHT_UP);
      else if (command.type === "swap") onSwap();
      else onPause();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, angle, onFire, onSwap, onPause]);

  const offset = boardOffset(state);
  const dots = playing && !state.flight && angle !== null ? aimDots(traceShot(state.board.bubbles, state.board.shift, angle, offset).path) : [];

  return (
    <div ref={stage} className="bc-stage">
      <div style={{ width: court.width * scale, height: HEIGHT * scale }}>
        <div
          ref={field}
          className="bc-field"
          data-shake={heartLost}
          style={{ width: court.width, height: HEIGHT, transform: `scale(${scale})` }}
          onPointerDown={(e) => {
            if (!playing || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            held.current = true;
            aimAt(e);
          }}
          // A mouse aims while hovering; a finger only while it is down.
          onPointerMove={(e) => { if (playing && (held.current || e.pointerType === "mouse")) aimAt(e); }}
          onPointerUp={(e) => {
            if (!held.current) return;
            held.current = false;
            const next = aimAt(e);
            if (next !== null) onFire(next);
          }}
          onPointerCancel={() => { held.current = false; }}
        >
          <div className="bc-board" data-intro={!view.ready} style={{ translate: `0 ${offset}px` }}>
            {state.board.bubbles.map((b) => {
              const { x, y } = cellCenter(b, state.board.shift);
              return <Bubble key={b.id} bubble={b} x={x} y={y} scale={scale} ring={b.id === answerId} />;
            })}
            {fx.map((f) => (f.kind === "points"
              ? <span key={f.id} className="bc-points" style={place(f.at)}>+{f.gain}</span>
              : (
                <span key={f.id} className={`bc-ghost bc-${f.kind}`}>
                  <Bubble bubble={f.bubble} x={f.bubble.center.x} y={f.bubble.center.y} scale={scale} />
                  {f.kind === "pop" && [0, 1, 2, 3, 4, 5].map((i) => (
                    <b key={i} style={{ ...place(f.bubble.center), background: BAN_CHU_COLORS[f.bubble.color]?.bg ?? BAN_CHU_ROCK.bg, "--a": `${i * 60}deg` } as CSSProperties} />
                  ))}
                </span>
              )))}
          </div>
          {dots.map((dot, i) => <span key={i} className="bc-dot" style={{ ...place(dot), opacity: 1 - i * 0.04 }} />)}
          <span className="bc-line" data-danger={banChuInDanger(state)} style={{ top: court.deadlineY - court.top }} />
          <span className="bc-ammo" data-bomb={state.bomb} aria-live="polite" style={place(ball ?? court.launcher)}>{state.ammo.meaningVi}</span>
          <button
            type="button"
            className="bc-swap"
            style={place({ x: court.launcher.x + size.colStep * 1.9, y: court.launcher.y })}
            disabled={!state.next || !!state.flight || !playing}
            aria-label={state.next ? `Đổi đạn, đạn kế tiếp: ${state.next.meaningVi}` : "Không còn đạn để đổi"}
            // Not taking focus keeps Space firing after a click on this button.
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
            onClick={onSwap}
          >
            <small>Đổi</small>
            {state.next?.meaningVi}
          </button>
        </div>
      </div>
    </div>
  );
};
