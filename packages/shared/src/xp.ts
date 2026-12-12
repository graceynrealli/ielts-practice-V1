import { z } from "zod";
import { DIFFICULTIES, difficultySchema, type Difficulty } from "./difficulty";

export const XP_MIN = 0;
export const XP_MAX = 1000;

const xpAmount = z
  .number({ required_error: "Nhập số nguyên từ 0 đến 1000", invalid_type_error: "Nhập số nguyên từ 0 đến 1000" })
  .int("Nhập số nguyên từ 0 đến 1000")
  .min(XP_MIN, "Nhập số nguyên từ 0 đến 1000")
  .max(XP_MAX, "Nhập số nguyên từ 0 đến 1000");

/** XP per difficulty: integers 0..1000, all three required (AC35). */
export const xpValuesSchema = z.object({ easy: xpAmount, medium: xpAmount, hard: xpAmount });
export type XpValues = z.infer<typeof xpValuesSchema>;

/** Body of `PUT /admin/xp-config`: the three values plus the optimistic-lock version (AC37). */
export const xpConfigUpdateSchema = xpValuesSchema.extend({ rowVersion: z.number().int().nonnegative() });
export type XpConfigUpdate = z.infer<typeof xpConfigUpdateSchema>;

/** Response of `GET /admin/xp-config`. */
export const xpConfigAdminSchema = xpValuesSchema.extend({
  rowVersion: z.number().int().nonnegative(),
  updatedBy: z.string().nullable().optional(),
  updatedAt: z.string(),
});
export type XpConfigAdmin = z.infer<typeof xpConfigAdminSchema>;

/** D7: used until the real config is loaded (guests, offline). */
export const DEFAULT_XP_CONFIG: Readonly<XpValues> = Object.freeze({ easy: 10, medium: 20, hard: 30 });

export const xpFor = (config: XpValues, difficulty: Difficulty): number => config[difficulty];

/** Most XP one lesson can ever give: the sum over the three difficulties (D8). Multiply by lessons for a total cap. */
export const maxXp = (config: XpValues, lessons = 1): number =>
  lessons * DIFFICULTIES.reduce((sum, d) => sum + config[d], 0);

/** What a guest keeps on the device for one (lesson, difficulty) pair. */
export const guestLevelSchema = z.object({
  lessonId: z.string(),
  difficulty: difficultySchema,
  status: z.enum(["attempted", "passed"]),
  bestScore: z.number().int().min(0).max(100).nullable(),
  /** XP granted when the pair was first passed (D10); 0 if never passed or the config was 0. */
  xpAwarded: z.number().int().min(0),
});
export type GuestLevel = z.infer<typeof guestLevelSchema>;

export interface GuestAward {
  /** New list; the input is not mutated. */
  levels: GuestLevel[];
  /** XP granted by this attempt (0 unless it is the first pass of the pair). */
  xpAwarded: number;
  firstPass: boolean;
}

/**
 * AC45: guest XP with the same rules as the server. One award per (lesson, difficulty), at the
 * first full pass; a later pass or any "retry" gives 0; a config of 0 still counts as passed.
 */
export const awardGuestLevel = (
  levels: readonly GuestLevel[],
  lessonId: string,
  difficulty: Difficulty,
  result: { score: number; passed: boolean; mode?: "full" | "retry" },
  config: XpValues,
): GuestAward => {
  const unchanged: GuestAward = { levels: levels.map((l) => ({ ...l })), xpAwarded: 0, firstPass: false };
  if (result.mode === "retry") return unchanged;

  const index = levels.findIndex((l) => l.lessonId === lessonId && l.difficulty === difficulty);
  const current = index >= 0 ? levels[index] : undefined;
  const firstPass = result.passed && current?.status !== "passed";
  const xpAwarded = firstPass ? xpFor(config, difficulty) : 0;
  const bestScore = Math.max(current?.bestScore ?? 0, result.score);
  const next: GuestLevel = {
    lessonId,
    difficulty,
    status: result.passed || current?.status === "passed" ? "passed" : "attempted",
    bestScore,
    xpAwarded: (current?.xpAwarded ?? 0) + xpAwarded,
  };
  const out = unchanged.levels;
  if (index >= 0) out[index] = next;
  else out.push(next);
  return { levels: out, xpAwarded, firstPass };
};

export const guestTotalXp = (levels: readonly GuestLevel[]): number => levels.reduce((sum, l) => sum + l.xpAwarded, 0);

export const guestXpByDifficulty = (levels: readonly GuestLevel[]): XpValues => {
  const out: XpValues = { easy: 0, medium: 0, hard: 0 };
  for (const l of levels) out[l.difficulty] += l.xpAwarded;
  return out;
};
