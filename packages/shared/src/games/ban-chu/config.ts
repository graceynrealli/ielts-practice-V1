/** Every number of Bắn chữ (FEAT-021). Court units: a court 390 wide, scaled evenly on every screen. */
export const BAN_CHU_GAME = "banchu";

export const BAN_CHU = {
  court: { width: 390, top: 96, bottom: 800, launcher: { x: 195, y: 736 }, deadlineY: 611, cancelBelowY: 780, maxCssWidth: 430 },
  bubble: { radius: 31, textWidth: 56, colStep: 64, rowStep: 56, stagger: 32, origin: { x: 35, y: 127 }, longRowCols: 6, shortRowCols: 5 },
  distance: { hit: 52, cluster: 70, bomb: 140 },
  aim: { minDeg: 12, maxDeg: 168, scanStepDeg: 1.5, maxBounces: 40, dotStart: 20, dotSpacing: 28, dotCount: 20 },
  rows: { start: 5, min: 4, max: 9, keptAfterDeadline: 8 },
  /** Time the ceiling takes to come down one row: it gets shorter the longer a ván lasts. */
  pace: { startMs: 9_000, fasterByMs: 1_000, fasterEveryMs: 60_000, minMs: 5_000 },
  lives: 3,
  miss: { hintMs: 1400 },
  color: { sameAsLeft: 0.28, sameAsBelow: 0.2, belowMaxDx: 40 },
  score: { pop: 10, drop: 20, clearBonus: 500, maxMultiplier: 5, hitsPerStep: 2, bombEvery: 4 },
  /** Where each device keeps its own best score. */
  recordKey: "banChu.best",
  /** Speed of a shot in court units per millisecond, and how long the screen effects last. */
  flight: { unitsPerMs: 1.5 },
  effects: { introMs: 600, popMs: 350, fallMs: 700, floatMs: 900, heartLostMs: 1700 },
  keys: { slowDeg: 2, fastDeg: 10 },
  words: { batch: 80, minBatch: 50, minLength: 3, maxLength: 8, levelsAbove: 1 },
  xp: { perWord: 1, maxPerRound: 8, msPerWord: 1_000, minWordsForRound: 5 },
  font: { base: 15, long: 13, longest: 12, longFrom: 6, longestFrom: 7, minCssPx: 11 },
  missedShown: 6,
  mobilePlatforms: ["ios"],
} as const;

/** Each colour also has its own mark, so clusters stay readable without colour (AC10). */
export const BAN_CHU_COLORS = [
  { bg: "#3aa0ff", edge: "#1c72c4", fg: "#04213f", symbol: "●" },
  { bg: "#ffc21a", edge: "#d99a00", fg: "#4a2f00", symbol: "▲" },
  { bg: "#3fd08a", edge: "#178f58", fg: "#06301d", symbol: "■" },
  { bg: "#ff8177", edge: "#d24a40", fg: "#45100b", symbol: "◆" },
] as const;

export const BAN_CHU_ROCK = { bg: "#c3d0c8", edge: "#8fa297", fg: "#1e2b25", color: -1 } as const;
