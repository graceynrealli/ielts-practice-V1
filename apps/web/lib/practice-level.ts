import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty, type LevelStatus } from "@ielts/shared";

/** A lesson opened like a new one: theory first, practice from its own button. */
export const lessonHref = (slug: string): string => `/lessons/${slug}`;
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
    `Cấp ${DIFFICULTY_LABEL[difficulty]}`,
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

export type ResultAction = "restart" | "retry-wrong" | "level" | "next" | "roadmap";
export interface ResultButton {
  action: ResultAction;
  /** Set for "level": the cấp this button opens. */
  difficulty?: Difficulty;
  primary: boolean;
}

export interface ResultPlan {
  /** "Làm cấp khác": harder, easier, redo, retry wrong. */
  other: ResultButton[];
  /** "Sang bài tiếp theo", or back to the roadmap on the last lesson. */
  forward: ResultButton;
}

const rank = (d: Difficulty): number => DIFFICULTIES.indexOf(d);

/**
 * End of one cấp (= end of the lesson run), FEAT-015. Two groups: another cấp (harder, easier, redo; retry wrong first
 * when something is wrong) and the next lesson. Passed: the next lesson is the main button. Not passed: the first
 * "other" button is (retry wrong, else redo). The harder cấp is offered only after a pass of the current one.
 */
export const resultPlan = (input: {
  mode: "full" | "retry";
  passed: boolean;
  wrongCount: number;
  hasNext: boolean;
  difficulty: Difficulty | undefined;
  /** Cấp that have questions in this lesson. */
  available: readonly Difficulty[];
}): ResultPlan => {
  const { mode, passed, wrongCount, hasNext, difficulty, available } = input;
  const forwardAction: ResultAction = hasNext ? "next" : "roadmap";
  const done = mode === "full" && passed;
  const other: ResultButton[] = [];
  if (wrongCount > 0 && !done) other.push({ action: "retry-wrong", primary: false });
  if (difficulty !== undefined) {
    const harder = available.filter((d) => rank(d) > rank(difficulty)).sort((a, b) => rank(a) - rank(b))[0];
    if (done && harder !== undefined) other.push({ action: "level", difficulty: harder, primary: false });
    const easier = available.filter((d) => rank(d) < rank(difficulty)).sort((a, b) => rank(b) - rank(a));
    for (const d of easier) other.push({ action: "level", difficulty: d, primary: false });
  }
  other.push({ action: "restart", primary: false });
  const first = other[0];
  if (!done && first) first.primary = true;
  return { other, forward: { action: forwardAction, primary: done } };
};

export const RESULT_BUTTON_TEXT: Record<Exclude<ResultAction, "level">, string> = {
  restart: "Ôn lại cấp này",
  "retry-wrong": "Làm lại câu sai",
  next: "Sang bài tiếp theo",
  roadmap: "Về Lộ trình",
};

/** "Khó hơn: cấp Vừa" / "Dễ hơn: cấp Dễ". */
export const levelButtonText = (target: Difficulty, current: Difficulty): string =>
  `${rank(target) > rank(current) ? "Khó hơn" : "Dễ hơn"}: cấp ${DIFFICULTY_LABEL[target]}`;
