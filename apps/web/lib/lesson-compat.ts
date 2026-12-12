import { assignDifficultyByRule, difficultySchema } from "@ielts/shared";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * An API that does not send `difficulty` yet (older deploy) must not make every lesson fail to parse.
 * When any exercise lacks a valid `difficulty`, the whole list is split by the D1 rule, exactly like the
 * server does for old lessons; nothing else in the lesson changes.
 */
export const withDifficulty = (raw: unknown): unknown => {
  if (!isRecord(raw) || !Array.isArray(raw["exercises"])) return raw;
  const exercises: unknown[] = raw["exercises"];
  const missing = exercises.some((e) => !isRecord(e) || !difficultySchema.safeParse(e["difficulty"]).success);
  if (!missing || !exercises.every(isRecord)) return raw;
  return { ...raw, exercises: assignDifficultyByRule(exercises) };
};
