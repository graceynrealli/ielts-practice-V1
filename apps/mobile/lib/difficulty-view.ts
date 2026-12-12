import {
  DIFFICULTY_LABEL,
  difficultySchema,
  difficultySummary,
  levelStatusOf,
  type Difficulty,
  type Exercise,
  type LevelState,
  type LevelStatus,
  type XpValues,
} from "@ielts/shared";

/** The route param `practice/[difficulty]`; null for anything that is not easy, medium or hard. */
export const parseDifficulty = (value: unknown): Difficulty | null => {
  const parsed = difficultySchema.safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? parsed.data : null;
};

export const STATUS_TEXT: Record<LevelStatus, string> = {
  not_started: "Chưa làm",
  attempted: "Chưa đạt",
  passed: "Đạt",
};

/** Mark first, so the state is never told by colour alone. */
export const STATUS_MARK: Record<LevelStatus, string> = { not_started: "○", attempted: "✗", passed: "✓" };

export interface LevelCard {
  difficulty: Difficulty;
  label: string;
  /** "12 câu" */
  questions: string;
  /** "3 cấp" */
  levels: string;
  status: LevelStatus;
  statusText: string;
  /** "tối đa +20 XP" */
  xpText: string;
  /** One phrase for the screen reader, without the status (for when the status is not known yet). */
  baseLabel: string;
  /** `baseLabel` plus the status. */
  accessibilityLabel: string;
}

/** Cards for the level picker: Dễ, Vừa, Khó order, empty difficulties hidden (AC5, AC6, D6). */
export const levelCards = (
  lesson: { exercises: readonly Exercise[] },
  states: readonly LevelState[] | null | undefined,
  config: XpValues,
): LevelCard[] =>
  difficultySummary(lesson).map((s) => {
    const label = DIFFICULTY_LABEL[s.difficulty];
    const status = levelStatusOf(states, s.difficulty);
    const questions = `${s.questions} câu`;
    const levels = `${s.levels} cấp`;
    const xpText = `tối đa +${config[s.difficulty]} XP`;
    return {
      difficulty: s.difficulty,
      label,
      questions,
      levels,
      status,
      statusText: STATUS_TEXT[status],
      xpText,
      baseLabel: `Mức ${label}, ${questions}, ${levels}, ${xpText}`,
      accessibilityLabel: `Mức ${label}, ${questions}, ${levels}, ${xpText}, ${STATUS_TEXT[status]}`,
    };
  });

/** A lesson with no exercise in any difficulty has nothing to pick. */
export const hasLevels = (lesson: { exercises: readonly Exercise[] }): boolean => difficultySummary(lesson).length > 0;

export type ResultButton = "retry-level" | "retry-wrong" | "other-level" | "next" | "roadmap";

/**
 * AC10 buttons, main one first. Failed: "Làm lại mức này", then "Làm lại câu sai" (only when something was wrong),
 * then "Chọn mức khác". Passed: "Chọn mức khác" and "Bài tiếp theo" or "Về lộ trình".
 * The wrong-only retry itself (state.mode === "retry") keeps the verdict of the first run.
 */
export const resultButtons = (o: { passed: boolean; hasWrong: boolean; hasNext: boolean }): ResultButton[] => {
  const forward: ResultButton = o.hasNext ? "next" : "roadmap";
  if (o.passed) return [forward, "other-level", ...(o.hasWrong ? (["retry-wrong"] as const) : [])];
  return ["retry-level", ...(o.hasWrong ? (["retry-wrong"] as const) : []), "other-level"];
};

export const RESULT_BUTTON_LABEL: Record<ResultButton, string> = {
  "retry-level": "Làm lại mức này",
  "retry-wrong": "Làm lại câu sai",
  "other-level": "Chọn mức khác",
  next: "Bài tiếp theo",
  roadmap: "Về lộ trình",
};

/** "Mức Dễ: Đạt" / "Mức Dễ: Chưa đạt (cần đúng hết)". */
export const verdictText = (difficulty: Difficulty, passed: boolean): string =>
  `Mức ${DIFFICULTY_LABEL[difficulty]}: ${passed ? "Đạt" : "Chưa đạt (cần đúng hết)"}`;
