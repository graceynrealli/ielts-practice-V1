import { GHEPCHU_RULES } from "./config";

export type WordState = { wrong: number; hints: { position: number; letter: string }[]; solved: boolean; revealed: boolean };
/** clean: right first time without hints. */
export type Outcome = "clean" | "helped" | "revealed";

/** Null while the word is still being played. */
export const outcomeOf = (state: WordState): Outcome | null => {
  if (state.revealed) return "revealed";
  if (!state.solved) return null;
  return state.wrong > 0 || state.hints.length > 0 ? "helped" : "clean";
};

/** The learner always places at least one letter, so the last blank is never opened. */
export const maxHintsFor = (blanks: number): number => Math.max(0, Math.min(GHEPCHU_RULES.hintPerWord, blanks - 1));

/**
 * The first position a hint should open: a blank that is empty or wrong. Null when at most one such blank
 * is left, so the learner always places the last letter.
 * `slots` covers the whole word (letter = shown, null = blank); `filled` covers the blanks only, in order.
 */
export const hintTarget = (word: string, slots: readonly (string | null)[], filled: readonly (string | null)[]): { position: number; letter: string } | null => {
  const blanks = slots.flatMap((shown, position) => (shown === null ? [position] : []));
  const open = blanks.filter((position, blank) => filled[blank] !== word.charAt(position));
  const first = open[0];
  return first === undefined || open.length < 2 ? null : { position: first, letter: word.charAt(first) };
};

/** Clean words in a row, counting back from the last finished one. `order` lists word indexes as they were finished. */
export const cleanStreak = (states: readonly WordState[], order: readonly number[]): number => {
  let streak = 0;
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const state = states[order[i] as number];
    if (!state || outcomeOf(state) !== "clean") break;
    streak += 1;
  }
  return streak;
};

const countOf = (outcomes: readonly Outcome[], outcome: Outcome): number => outcomes.filter((o) => o === outcome).length;
const solvedEnough = (outcomes: readonly Outcome[]): boolean =>
  outcomes.length > 0 && outcomes.length - countOf(outcomes, "revealed") >= outcomes.length * GHEPCHU_RULES.solvedShare;

export const ghepChuStars = (outcomes: readonly Outcome[]): 0 | 1 | 2 | 3 => {
  if (!solvedEnough(outcomes)) return 0;
  const clean = countOf(outcomes, "clean");
  if (clean >= outcomes.length * GHEPCHU_RULES.threeStarCleanShare) return 3;
  return clean >= outcomes.length * GHEPCHU_RULES.twoStarCleanShare ? 2 : 1;
};

/** Hints earned when a round ends. */
export const roundBonus = ({ outcomes, isReview, tooFast }: { outcomes: readonly Outcome[]; isReview: boolean; tooFast: boolean }): number => {
  if (tooFast) return 0;
  if (isReview) {
    const allSolved = countOf(outcomes, "revealed") === 0;
    return outcomes.length >= GHEPCHU_RULES.reviewMinWords && allSolved ? GHEPCHU_RULES.reviewBonus : 0;
  }
  if (!solvedEnough(outcomes)) return 0;
  return GHEPCHU_RULES.finishBonus + (ghepChuStars(outcomes) === 3 ? GHEPCHU_RULES.perfectBonus : 0);
};

export const addHints = (balance: number, amount: number): { balance: number; added: number } => {
  const added = Math.max(0, Math.min(amount, GHEPCHU_RULES.hintCap - balance));
  return { balance: balance + added, added };
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** The learner's calendar day as a day number; store it when a gift is claimed. */
export const giftDay = (at: Date, tzOffsetMinutes: number): number => Math.floor((at.getTime() + tzOffsetMinutes * 60_000) / DAY_MS);

export type LastGift = { at: Date; day: number };

/** A local day later than any already claimed, and long enough since the last claim. The stored day stops timezone switching from paying twice. */
export const giftAvailable = (lastGift: LastGift | null, now: Date, tzOffsetMinutes: number): boolean =>
  lastGift === null ||
  (giftDay(now, tzOffsetMinutes) > lastGift.day && now.getTime() - lastGift.at.getTime() >= GHEPCHU_RULES.giftMinGapMs);
