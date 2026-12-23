/** Lật thẻ rules (FEAT-019, mock approved 2026-12-23). Web, app and API read them from here. */
export const MEMORY_RULES = {
  durationMs: 120_000,
  warnMs: 10_000,
  /** Board sizes in order; the last one repeats until `maxBoards`. */
  stages: [
    { pairs: 4, cols: 2, peekMs: 3000 },
    { pairs: 6, cols: 3, peekMs: 3000 },
    { pairs: 8, cols: 4, peekMs: 4000 },
  ],
  maxBoards: 5,
  pairPoints: 10,
  streakStep: 5,
  streakCap: 4,
  boardBonus: 50,
  missMs: 1100,
  clearMs: 1300,
  starAt: [8, 14, 20],
  pairsPerXp: 3,
} as const;

export type MemoryStage = (typeof MEMORY_RULES.stages)[number];

export const memoryStage = (board: number): MemoryStage => MEMORY_RULES.stages[Math.min(board, MEMORY_RULES.stages.length - 1)] ?? MEMORY_RULES.stages[0];

/** Words one ván needs when every board is dealt. */
export const MEMORY_WORD_COUNT: number = Array.from({ length: MEMORY_RULES.maxBoards }, (_, i) => memoryStage(i).pairs).reduce<number>((a, b) => a + b, 0);

/** Words the learner got to see: every board up to the one they were on. */
export const memoryWordsShown = (pairs: number, dealt: number): number => {
  let shown = 0;
  for (let board = 0; shown <= pairs && shown < dealt; board += 1) shown += memoryStage(board).pairs;
  return Math.min(shown, dealt);
};

export const memoryStars = (pairs: number): number => MEMORY_RULES.starAt.filter((at) => pairs >= at).length;
