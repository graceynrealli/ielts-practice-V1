import { VOCAB_LEVELS, type GameWord, type MemoryStyle, type RoomSettings, type VocabLevel } from "@ielts/shared";

export type DealInput = {
  settings: RoomSettings;
  /** Published words of the room's topic. */
  pool: readonly GameWord[];
  /** One per player. */
  levels: readonly VocabLevel[];
  /** Words either player has met lately. */
  recentIds: readonly string[];
  /** The Lật thẻ board style in force now. */
  memoryStyle(): Promise<MemoryStyle>;
  seed: number;
};

/** How one game prepares a match; `D` is what its rules' `createMatch` takes. */
export type DuelDealer<D = unknown> = {
  /** Whether a room can be opened on these words (already filtered by topic). */
  canDeal(pool: readonly GameWord[]): boolean;
  deal(input: DealInput): D | Promise<D>;
};

/** A match is played at the level of the one who is further behind. */
export const lowerLevel = (levels: readonly VocabLevel[]): VocabLevel =>
  VOCAB_LEVELS[Math.min(...levels.map((level) => VOCAB_LEVELS.indexOf(level)))] ?? "A1";
