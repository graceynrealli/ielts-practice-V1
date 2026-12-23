import { MEMORY_RULES } from "./rules";

/** 1 XP per few pairs; a ván with any pair earns at least 1. */
export const memoryXp = (pairs: number, maxXp: number): number => (pairs <= 0 ? 0 : Math.max(1, Math.min(maxXp, Math.floor(pairs / MEMORY_RULES.pairsPerXp))));
