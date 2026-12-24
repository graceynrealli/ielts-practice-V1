import { ghepChuSummarySchema, outcomeOf, type Outcome } from "@ielts/shared";
import { z } from "zod";

const wordStateSchema = z.object({
  wrong: z.number().int(),
  hints: z.array(z.object({ position: z.number().int(), letter: z.string() })),
  solved: z.boolean(),
  revealed: z.boolean(),
  /** Last check attempt counted, and what it paid, so a resend answers the same. */
  attempt: z.number().int(),
  lastAdded: z.number().int(),
});

const roundStateSchema = z.object({
  words: z.array(wordStateSchema),
  /** Word indexes in the order they were finished, for the clean streak. */
  order: z.array(z.number().int()),
  topic: z.string().nullable(),
  /** The first ván of a review chain; null for a normal ván. */
  reviewOf: z.string().nullable(),
  reviewPaid: z.boolean().default(false),
  /** Set when the ván ends. */
  summary: ghepChuSummarySchema.optional(),
});

export type GhepChuRoundState = z.infer<typeof roundStateSchema>;
export type GhepChuWordState = GhepChuRoundState["words"][number];

export const freshState = (count: number, topic: string | null = null, reviewOf: string | null = null): GhepChuRoundState => ({
  words: Array.from({ length: count }, () => ({ wrong: 0, hints: [], solved: false, revealed: false, attempt: 0, lastAdded: 0 })),
  order: [],
  topic,
  reviewOf,
  reviewPaid: false,
});

/** Stored state, or a fresh one for a ván dealt before the state column existed. */
export const parseState = (stored: unknown, count: number): GhepChuRoundState => (stored ? roundStateSchema.parse(stored) : freshState(count));

export const outcomes = (state: GhepChuRoundState): (Outcome | null)[] => state.words.map(outcomeOf);
