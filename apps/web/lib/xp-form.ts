import { DIFFICULTIES, DIFFICULTY_LABEL, xpConfigUpdateSchema, XP_MAX, XP_MIN, type Difficulty, type XpConfigUpdate, type XpValues } from "@ielts/shared";

/** Pure logic of the `/admin/xp` form: raw text in, a request body or per-field errors out (AC35). */

export type XpFormText = Record<Difficulty, string>;
export type XpFieldErrors = Partial<Record<Difficulty, string>>;

export const XP_FIELD_ERROR = `Nhập số nguyên từ ${XP_MIN} đến ${XP_MAX}`;

export const toFormText = (values: XpValues): XpFormText => ({
  easy: String(values.easy), medium: String(values.medium), hard: String(values.hard),
});

const WHOLE = /^\d+$/;

export type XpFormResult = { ok: true; body: XpConfigUpdate } | { ok: false; errors: XpFieldErrors };

/** Validates the three inputs; a blank, decimal, negative, textual or out-of-range value is an error beside its own field. */
export const parseXpForm = (text: XpFormText, rowVersion: number): XpFormResult => {
  const errors: XpFieldErrors = {};
  const numbers: Partial<Record<Difficulty, number>> = {};
  for (const d of DIFFICULTIES) {
    const raw = text[d].trim();
    numbers[d] = WHOLE.test(raw) ? Number(raw) : Number.NaN;
  }
  const parsed = xpConfigUpdateSchema.safeParse({ ...numbers, rowVersion });
  if (parsed.success) return { ok: true, body: parsed.data };
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (key === "easy" || key === "medium" || key === "hard") errors[key] = XP_FIELD_ERROR;
  }
  // NaN reports a type error on its own field already; guard against an empty list so a failure always shows something.
  if (Object.keys(errors).length === 0) for (const d of DIFFICULTIES) errors[d] = XP_FIELD_ERROR;
  return { ok: false, errors };
};

/** Field errors out of the API's 400 (`errors[].path` is `easy|medium|hard|rowVersion`). */
export const serverFieldErrors = (errors: readonly { path: string; message: string }[]): XpFieldErrors => {
  const out: XpFieldErrors = {};
  for (const e of errors) {
    const key = e.path.split(".")[0];
    if (key === "easy" || key === "medium" || key === "hard") out[key] = XP_FIELD_ERROR;
  }
  return out;
};

/** The 400 says the row version is stale (`rowVersion` path): the form must reload, not just fix a field. */
export const hasRowVersionError = (errors: readonly { path: string }[]): boolean => errors.some((e) => e.path.split(".")[0] === "rowVersion");

/** Levels whose value is 0 (valid; the level gives no XP), for the note under the field. */
export const isZero = (raw: string): boolean => WHOLE.test(raw.trim()) && Number(raw.trim()) === 0;

export const sameValues = (a: XpValues, b: XpValues): boolean => DIFFICULTIES.every((d) => a[d] === b[d]);

/** One line per level from an audit `detail` of `xp.config.update`: "Dễ: 10 → 15"; unchanged levels are skipped. Null for any other detail. */
export const describeXpDetail = (detail: Record<string, unknown> | null | undefined): string[] | null => {
  if (!detail) return null;
  const { old: before, new: after } = detail as { old?: unknown; new?: unknown };
  if (typeof before !== "object" || before === null || typeof after !== "object" || after === null) return null;
  const lines: string[] = [];
  for (const d of DIFFICULTIES) {
    const from = (before as Record<string, unknown>)[d];
    const to = (after as Record<string, unknown>)[d];
    if (typeof to === "number" && from !== to) lines.push(`${DIFFICULTY_LABEL[d]}: ${typeof from === "number" ? from : "?"} → ${to}`);
  }
  return lines;
};
