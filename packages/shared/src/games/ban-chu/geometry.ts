import { BAN_CHU } from "./config";
import type { BanChuBubble, BanChuWord, Cell, Point } from "./types";

const { court, bubble: size, aim, distance } = BAN_CHU;
const LEFT_WALL = size.radius;
const RIGHT_WALL = court.width - size.radius;
const CEILING = size.origin.y;

/** Rows alternate between 6 and 5 bubbles; `shift` flips the pattern each time a row is pushed. */
export const colsInRow = (row: number, shift: number): number => ((row + shift) % 2 ? size.shortRowCols : size.longRowCols);

export const cellCenter = ({ row, col }: Cell, shift: number): Point => ({
  x: size.origin.x + col * size.colStep + ((row + shift) % 2 ? size.stagger : 0),
  y: size.origin.y + row * size.rowStep,
});

export const clampAim = (angleDeg: number): number => Math.min(aim.maxDeg, Math.max(aim.minDeg, angleDeg));

/** Angle for a finger or pointer position, or null when it is below the launcher and the shot is cancelled. */
export const aimFromPoint = ({ x, y }: Point): number | null => {
  if (y > court.cancelBelowY) return null;
  const up = Math.max(court.launcher.y - y, 1);
  return clampAim((Math.atan2(up, x - court.launcher.x) * 180) / Math.PI);
};

export type Shot = { hitId: number | null; path: Point[]; end: Point };

/** Distance along a unit ray to where it first comes within `radius` of `center`. */
const rayToCircle = (from: Point, dir: Point, center: Point, radius: number): number => {
  const ox = from.x - center.x;
  const oy = from.y - center.y;
  const along = ox * dir.x + oy * dir.y;
  const inside = ox * ox + oy * oy - radius * radius;
  const disc = along * along - inside;
  if (disc < 0) return Infinity;
  const t = -along - Math.sqrt(disc);
  return t >= 0 ? t : inside < 0 && along < 0 ? 0 : Infinity;
};

/** `offsetY` is how far the board sits from its resting rows while it creeps down (negative: higher up). */
export const traceShot = (bubbles: readonly BanChuBubble[], shift: number, angleDeg: number, offsetY = 0): Shot => {
  const radians = (angleDeg * Math.PI) / 180;
  const dir = { x: Math.cos(radians), y: -Math.sin(radians) };
  let from: Point = { ...court.launcher };
  const path: Point[] = [from];
  const targets = bubbles.map((b) => {
    const center = cellCenter(b, shift);
    return { id: b.id, center: { x: center.x, y: center.y + offsetY } };
  });

  for (let bounce = 0; bounce <= aim.maxBounces; bounce += 1) {
    const toCeiling = dir.y < 0 ? (CEILING + offsetY - from.y) / dir.y : Infinity;
    const toWall = dir.x > 0 ? (RIGHT_WALL - from.x) / dir.x : dir.x < 0 ? (LEFT_WALL - from.x) / dir.x : Infinity;
    let travel = Math.min(toCeiling, toWall);
    let hitId: number | null = null;
    for (const target of targets) {
      const t = rayToCircle(from, dir, target.center, distance.hit);
      if (t <= travel) {
        travel = t;
        hitId = target.id;
      }
    }
    from = { x: from.x + dir.x * travel, y: from.y + dir.y * travel };
    path.push(from);
    if (hitId !== null || toCeiling <= toWall) return { hitId, path, end: from };
    dir.x = -dir.x;
  }
  return { hitId: null, path, end: from };
};

/** Words some angle can hit: the ammunition is only ever picked from these (AC12). */
export const reachableWords = (bubbles: readonly BanChuBubble[], shift: number, offsetY = 0): BanChuWord[] => {
  const byId = new Map(bubbles.map((b) => [b.id, b] as const));
  const found = new Map<string, BanChuWord>();
  for (let angle = aim.minDeg; angle <= aim.maxDeg; angle += aim.scanStepDeg) {
    const { hitId } = traceShot(bubbles, shift, angle, offsetY);
    const word = hitId === null ? null : (byId.get(hitId)?.word ?? null);
    if (word) found.set(word.id, word);
  }
  return [...found.values()];
};

/** Evenly spaced dots along the shot's path, bounces included. */
export const aimDots = (path: readonly Point[]): Point[] => {
  const dots: Point[] = [];
  let next: number = aim.dotStart;
  let walked = 0;
  for (let i = 1; i < path.length && dots.length < aim.dotCount; i += 1) {
    const a = path[i - 1] as Point;
    const b = path[i] as Point;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    while (next <= walked + length && dots.length < aim.dotCount) {
      const share = (next - walked) / length;
      dots.push({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share });
      next += aim.dotSpacing;
    }
    walked += length;
  }
  return dots;
};

/** Court units to screen pixels: the same scale both ways, so angles match on every device (AC34). */
export const courtScale = (width: number, height: number): number => Math.min(width / court.width, height / (court.bottom - court.top));

/** Font size in court units; grows when the court is small so text stays at least 11 px on screen. */
export const bubbleFontSize = (word: string, scale: number): number => {
  const { font } = BAN_CHU;
  const base = word.length > font.longestFrom - 1 ? font.longest : word.length > font.longFrom - 1 ? font.long : font.base;
  return Math.max(base, Math.ceil((font.minCssPx / scale) * 10) / 10);
};
