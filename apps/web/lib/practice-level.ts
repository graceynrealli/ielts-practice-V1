import { DIFFICULTY_LABEL, type Difficulty, type LevelStatus } from "@ielts/shared";

export const pickerHref = (slug: string): string => `/lessons/${slug}/practice`;
export const levelHref = (slug: string, difficulty: Difficulty): string => `/lessons/${slug}/practice/${difficulty}`;

export const STATUS_TEXT: Record<LevelStatus, string> = { not_started: "Chưa làm", attempted: "Chưa đạt", passed: "Đạt" };
/** Shown next to the words, never alone (AC3). */
export const STATUS_GLYPH: Record<LevelStatus, string> = { not_started: "○", attempted: "✗", passed: "✓" };

export interface CardInfo {
  difficulty: Difficulty;
  questions: number;
  status: LevelStatus;
  /** XP of this difficulty for a first pass; null hides it (unknown or 0, D11). */
  maxXp: number | null;
}

/** Spoken name of a card: level, size, state and XP, in one sentence (AC31). */
export const cardLabel = ({ difficulty, questions, status, maxXp }: CardInfo): string =>
  [
    `Mức ${DIFFICULTY_LABEL[difficulty]}`,
    `${questions} câu`,
    STATUS_TEXT[status],
    status !== "passed" && maxXp !== null && maxXp > 0 ? `tối đa cộng ${maxXp} điểm XP` : null,
  ]
    .filter((part): part is string => part !== null)
    .join(". ");

/** Arrow keys move between cards (AC31); any other key returns null. Wraps around. */
export const nextCardIndex = (key: string, index: number, count: number): number | null => {
  if (count <= 0) return null;
  if (key === "ArrowDown" || key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowUp" || key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
};

export type ResultAction = "restart" | "retry-wrong" | "pick-level" | "next" | "roadmap";
export interface ResultButton {
  action: ResultAction;
  primary: boolean;
}

/**
 * AC10. Failed full run: "Làm lại mức này" first, then "Làm lại câu sai" (only if something is wrong),
 * then "Chọn mức khác". Passed: "Bài tiếp theo" or "Về lộ trình", and "Chọn mức khác".
 * A retry of wrong items keeps the full-run choices so the learner can still redo the level.
 */
export const resultButtons = (input: { mode: "full" | "retry"; passed: boolean; wrongCount: number; hasNext: boolean }): ResultButton[] => {
  const { mode, passed, wrongCount, hasNext } = input;
  const forward: ResultAction = hasNext ? "next" : "roadmap";
  if (mode === "full" && passed) {
    return [
      { action: forward, primary: true },
      { action: "pick-level", primary: false },
    ];
  }
  const buttons: ResultButton[] = [];
  if (mode === "retry" && wrongCount > 0) buttons.push({ action: "retry-wrong", primary: true });
  buttons.push({ action: "restart", primary: buttons.length === 0 });
  if (mode === "full" && wrongCount > 0) buttons.push({ action: "retry-wrong", primary: false });
  buttons.push({ action: "pick-level", primary: false });
  return buttons;
};

export const RESULT_BUTTON_TEXT: Record<ResultAction, string> = {
  restart: "Làm lại mức này",
  "retry-wrong": "Làm lại câu sai",
  "pick-level": "Chọn mức khác",
  next: "Bài tiếp theo",
  roadmap: "Về lộ trình",
};
