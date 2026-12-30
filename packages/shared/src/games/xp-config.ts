import { z } from "zod";
import { BAN_CHU } from "./ban-chu/config";
import { DEFAULT_GAME_DAILY_CAP, applyDailyCap } from "./core/daily-cap";
import { MEMORY_RULES, memoryStage } from "./memory/rules";
import { wordSearchLevelSchema, type WordSearchLevel } from "./wordsearch/levels";

/** Game XP the admin configures (FEAT-032). Schemas of its api-contract.yaml. */
const MAX_XP = 1000;
const MAX_EVERY = 1000;

const xp = z.number().int().min(0).max(MAX_XP);

const perWordRule = z.object({ mode: z.literal("per_word"), xp, every: z.number().int().min(1).max(MAX_EVERY), max: xp.nullable() }).strict();
const perRoundRule = z.object({ mode: z.literal("per_round"), xp }).strict();
const boardsRule = z.object({ mode: z.literal("per_level"), boards: z.array(xp).length(MEMORY_RULES.maxBoards) }).strict();
const levelsRule = z
  .object({ mode: z.literal("per_level"), levels: z.object({ easy: xp, mid: xp, hard: xp }).strict() })
  .strict();

const basicRule = z.discriminatedUnion("mode", [perWordRule, perRoundRule]);
const memorySoloRule = z.discriminatedUnion("mode", [perWordRule, perRoundRule, boardsRule]);
const wordSearchSoloRule = z.discriminatedUnion("mode", [perWordRule, perRoundRule, levelsRule]);
const soloAndDuel = z.object({ solo: basicRule, duel: basicRule }).strict();

export const gameXpConfigSchema = z
  .object({
    /** Most XP all games together award one learner per day. */
    dailyCap: xp,
    /** Extra XP for the first eligible ván of the day; 0 switches it off. */
    firstWin: z.object({ xp, countsTowardCap: z.boolean() }).strict(),
    games: z
      .object({
        ghepchu: soloAndDuel,
        memory: z.object({ solo: memorySoloRule, duel: basicRule }).strict(),
        wordsearch: z.object({ solo: wordSearchSoloRule, duel: basicRule }).strict(),
        banchu: z.object({ solo: basicRule }).strict(),
      })
      .strict(),
  })
  .strict();
export type GameXpConfig = z.infer<typeof gameXpConfigSchema>;

export type XpRule = z.infer<typeof perWordRule> | z.infer<typeof perRoundRule> | z.infer<typeof boardsRule> | z.infer<typeof levelsRule>;

/** Body of PUT /admin/game-xp-config. */
export const gameXpConfigUpdateSchema = z.object({ config: gameXpConfigSchema, rowVersion: z.number().int().min(0) }).strict();

export const gameXpConfigAdminSchema = z.object({
  config: gameXpConfigSchema,
  rowVersion: z.number().int().min(0),
  updatedBy: z.string().nullable(),
  updatedAt: z.string().nullable(),
});
export type GameXpConfigAdmin = z.infer<typeof gameXpConfigAdminSchema>;

export const firstWinSchema = z.object({ xp, claimed: z.boolean() });
export type FirstWin = z.infer<typeof firstWinSchema>;

const onePerWord = { mode: "per_word", xp: 1, every: 1, max: null } as const;

/** What learners get until an admin saves something else: the XP from before FEAT-032, plus the bonus. */
export const DEFAULT_GAME_XP_CONFIG: GameXpConfig = {
  dailyCap: DEFAULT_GAME_DAILY_CAP,
  firstWin: { xp: 5, countsTowardCap: false },
  games: {
    ghepchu: { solo: onePerWord, duel: onePerWord },
    memory: { solo: { mode: "per_word", xp: 1, every: MEMORY_RULES.pairsPerXp, max: 6 }, duel: onePerWord },
    wordsearch: { solo: onePerWord, duel: onePerWord },
    banchu: { solo: { mode: "per_word", xp: BAN_CHU.xp.perWord, every: 1, max: BAN_CHU.xp.maxPerRound } },
  },
};

export type RoundXpInput = {
  /** Words or pairs that count, as the server checked them. */
  correct: number;
  /** Whether the ván meets the conditions for a bonus; per_round and Tìm từ per_level pay nothing otherwise. */
  eligible: boolean;
  /** Tìm từ only: the level the server dealt. */
  level?: WordSearchLevel;
};

/** Boards fully matched with this many pairs; the board in progress does not count. */
const memoryBoardsCleared = (pairs: number): number => {
  let cleared = 0;
  for (let used = memoryStage(0).pairs; cleared < MEMORY_RULES.maxBoards && used <= pairs; used += memoryStage(cleared).pairs) cleared += 1;
  return cleared;
};

/**
 * XP of one ván before the daily cap. Only for a ván that counts for XP: for one that does not (too fast,
 * first board not cleared, match cancelled or left) the caller pays 0 and does not ask.
 */
export const roundXp = (rule: XpRule, { correct, eligible, level }: RoundXpInput): number => {
  if (rule.mode === "per_word") return Math.min(Math.floor(correct / rule.every) * rule.xp, rule.max ?? Number.MAX_SAFE_INTEGER);
  if (rule.mode === "per_round") return eligible ? rule.xp : 0;
  if ("boards" in rule) return rule.boards.slice(0, memoryBoardsCleared(correct)).reduce((sum, value) => sum + value, 0);
  return eligible ? rule.levels[level ?? wordSearchLevelSchema.options[0]] : 0;
};

export type SettleGameXpInput = {
  /** XP of the ván before the cap. */
  earned: number;
  eligible: boolean;
  /** XP already received today that counts toward the cap. */
  cappedToday: number;
  dailyCap: number;
  firstWin: GameXpConfig["firstWin"];
  /** Whether today's bonus has been used. */
  bonusClaimed: boolean;
};

export type SettledGameXp = {
  xpAwarded: number;
  xpBonus: number;
  /** Whether xpBonus counts toward the cap. */
  bonusInCap: boolean;
  /** Whether this ván uses up today's bonus, even when the cap cut it to 0. */
  claimsBonus: boolean;
  dailyXpToday: number;
  capReached: boolean;
};

/** Applies the daily cap and the first-ván bonus to the XP of one ván. */
export const settleGameXp = ({ earned, eligible, cappedToday, dailyCap, firstWin, bonusClaimed }: SettleGameXpInput): SettledGameXp => {
  const xpAwarded = applyDailyCap(earned, cappedToday, { dailyCap });
  const claimsBonus = eligible && firstWin.xp > 0 && !bonusClaimed;
  const bonusInCap = claimsBonus && firstWin.countsTowardCap;
  const xpBonus = !claimsBonus ? 0 : bonusInCap ? applyDailyCap(firstWin.xp, cappedToday + xpAwarded, { dailyCap }) : firstWin.xp;
  const dailyXpToday = Math.min(dailyCap, cappedToday + xpAwarded + (bonusInCap ? xpBonus : 0));
  return { xpAwarded, xpBonus, bonusInCap, claimsBonus, dailyXpToday, capReached: dailyXpToday >= dailyCap };
};
