import type { Rng } from "../core";
import { BAN_CHU } from "./config";
import { descend, tick, type BanChuEvent, type BanChuState } from "./engine";
import { clampAim } from "./geometry";
import type { Point } from "./types";

/** What the web and the app screens share on top of the engine. */

/** Where a shot is after flying `distance` court units along its path. */
export const flightPoint = (path: readonly Point[], distance: number): { point: Point; done: boolean } => {
  let walked = 0;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1] as Point;
    const b = path[i] as Point;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (distance < walked + length) {
      const share = (distance - walked) / length;
      return { point: { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share }, done: false };
    }
    walked += length;
  }
  return { point: path[path.length - 1] ?? BAN_CHU.court.launcher, done: true };
};

/** One clock step: time runs, and the ceiling comes down if it is due. */
export const stepBanChu = (state: BanChuState, ms: number, rng: Rng): { state: BanChuState; events: BanChuEvent[] } => descend(tick(state, ms), rng);

export type AimCommand = { type: "aim"; angle: number } | { type: "fire" } | { type: "swap" } | { type: "pause" };

/** Keyboard controls of the web (AC42). Angles grow towards the left. */
export const aimKey = (key: string, shift: boolean, angleDeg: number): AimCommand | null => {
  const turn = shift ? BAN_CHU.keys.fastDeg : BAN_CHU.keys.slowDeg;
  if (key === "ArrowLeft") return { type: "aim", angle: clampAim(angleDeg + turn) };
  if (key === "ArrowRight") return { type: "aim", angle: clampAim(angleDeg - turn) };
  if (key === " " || key === "Enter") return { type: "fire" };
  if (key === "x" || key === "X") return { type: "swap" };
  if (key === "Escape") return { type: "pause" };
  return null;
};

/** How much to narrow a word that is wider than its bubble, so letters keep their 11 px height (AC34). */
export const squeezeToBubble = (textWidth: number, maxWidth: number): number => (textWidth > maxWidth ? maxWidth / textWidth : 1);

/** The best score of this device after a ván; `stored` is what the screen read back, if anything. */
export const banChuRecord = (stored: string | null, score: number): { best: number; isNew: boolean } => {
  const best = Number(stored) || 0;
  return score > best ? { best: score, isNew: true } : { best, isNew: false };
};
