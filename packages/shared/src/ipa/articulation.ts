/** Geometry of the mouth diagram (FEAT-018 section 12). Coordinates are in the SVG view box, face looking left. */

export type Point = readonly [number, number];

export type Pose = {
  /** 0 closed, 1 wide open: how far the lower teeth drop. */
  jaw: number;
  /** 0 lips touching, 1 wide apart. */
  lipGap: number;
  /** -1 spread, 0 neutral, 1 rounded and pushed forward. */
  rounding: number;
  /** 0 lips free, 1 lower lip touching the upper teeth. */
  lipTuck: number;
  /** Upper surface of the tongue, from tip to root. Every pose has the same number of points. */
  tongue: readonly Point[];
  /** 0 nose closed off, 1 velum lowered. */
  velum: number;
  voiced: boolean;
  /** 0 no air leaving the mouth, 1 a strong puff. */
  air: number;
};

export type Frame = { at: number; pose: Pose };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

const mix = (a: Pose, b: Pose, t: number): Pose => ({
  jaw: lerp(a.jaw, b.jaw, t),
  lipGap: lerp(a.lipGap, b.lipGap, t),
  rounding: lerp(a.rounding, b.rounding, t),
  lipTuck: lerp(a.lipTuck, b.lipTuck, t),
  tongue: a.tongue.map((p, i): Point => [lerp(p[0], b.tongue[i]![0], t), lerp(p[1], b.tongue[i]![1], t)]),
  velum: lerp(a.velum, b.velum, t),
  voiced: t < 0.5 ? a.voiced : b.voiced,
  air: lerp(a.air, b.air, t),
});

export const poseAt = (frames: readonly Frame[], t: number): Pose => {
  const next = frames.findIndex((f) => f.at >= t);
  if (next === 0) return frames[0]!.pose;
  if (next === -1) return frames.at(-1)!.pose;
  const from = frames[next - 1]!;
  const to = frames[next]!;
  return mix(from.pose, to.pose, smooth((t - from.at) / (to.at - from.at)));
};

/** Where the underside of the tongue returns to the tip, with the jaw closed. It drops as the jaw opens. */
const TONGUE_FLOOR: readonly Point[] = [[284, 244], [200, 232], [132, 212]];

const TONGUE_DROP = 26;

const round = (n: number) => Math.round(n * 10) / 10;

/** Smooth closed outline (Catmull-Rom turned into cubic Béziers). */
export const tonguePath = (surface: readonly Point[], jaw = 0): string => {
  const pts = [...surface, ...TONGUE_FLOOR.map(([x, y]): Point => [x, y + jaw * TONGUE_DROP])];
  const at = (i: number) => pts[(i + pts.length) % pts.length]!;
  const curves = pts.map((_, i) => {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return `C${[c1, c2, p2].map(([x, y]) => `${round(x)} ${round(y)}`).join(" ")}`;
  });
  return `M${round(at(0)[0])} ${round(at(0)[1])}${curves.join("")}Z`;
};
