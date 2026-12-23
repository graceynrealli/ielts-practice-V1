/** More moves per pair means less XP; a finished ván always earns at least 1. */
export const memoryXp = (pairs: number, moves: number = pairs * 3, maxXp: number): number => {
  const efficiency = Math.max(0, Math.min(1, (pairs * 3 - moves) / (pairs * 2) + 0.5));
  return Math.max(1, Math.round(maxXp * efficiency));
};
