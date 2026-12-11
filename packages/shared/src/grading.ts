/** Lowercase, unify apostrophes, drop punctuation and collapse spaces. */
export const normalizeAnswer = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const isTextAnswerCorrect = (input: string, accepted: readonly string[]): boolean => {
  const normalized = normalizeAnswer(input);
  return normalized.length > 0 && accepted.some((a) => normalizeAnswer(a) === normalized);
};
