import type { VocabLevel, VocabStatus } from "@ielts/shared";

export type VocabRow = {
  id: string;
  word: string;
  pos: string;
  meaningVi: string;
  level: VocabLevel;
  topic: string;
  exampleEn: string;
  status: VocabStatus;
  reviewedBy: string | null;
  rowVersion: number;
  updatedAt: Date;
};

export type VocabFilter = {
  q?: string | undefined;
  level?: VocabLevel | undefined;
  topic?: string | undefined;
  status?: VocabStatus | undefined;
  unreviewed?: boolean | undefined;
};

export type NewVocabRow = Pick<VocabRow, "word" | "pos" | "meaningVi" | "level" | "topic" | "exampleEn">;
export type VocabPatch = Partial<Pick<VocabRow, "pos" | "meaningVi" | "level" | "topic" | "exampleEn" | "status" | "reviewedBy">>;
/** A write only happens on a row that still has this version and one of these statuses. */
export type VocabExpected = { rowVersion: number; statuses: readonly VocabStatus[] };
export type VocabAction = "vocab.create" | "vocab.update" | "vocab.submit" | "vocab.publish" | "vocab.hide" | "vocab.review";

/** One audit row per write, with the word before and after. */
export const vocabAudit = (action: VocabAction, actorId: string, before: VocabRow | null, after: VocabRow) => {
  const values = ({ word, pos, meaningVi, level, topic, exampleEn, status, reviewedBy }: VocabRow) => ({ word, pos, meaningVi, level, topic, exampleEn, status, reviewedBy });
  return { actorId, action, entity: "vocab", entityId: after.id, detail: { before: before ? values(before) : null, after: values(after) } };
};

/** The vocabulary table as the admin sees it; the games read it through GamesStore. */
export type VocabStore = {
  /** Sorted by level, then word. `total` counts every match, not just the page. */
  list(filter: VocabFilter, page: { skip: number; take: number }): Promise<{ rows: VocabRow[]; total: number }>;
  get(id: string): Promise<VocabRow | null>;
  /** A new `draft` word, or the id of the word that already has this spelling. */
  create(word: NewVocabRow, actorId: string): Promise<{ row: VocabRow } | { existingId: string }>;
  /** Applies the patch, bumps rowVersion and records it, all or nothing. null when `expected` no longer matches. */
  change(id: string, expected: VocabExpected, patch: VocabPatch, actorId: string, action: VocabAction): Promise<VocabRow | null>;
  countPublishedByLevel(): Promise<Partial<Record<VocabLevel, number>>>;
  /** Display names by user id; unknown ids are absent. */
  userNames(ids: readonly string[]): Promise<Map<string, string>>;
};

export const VOCAB_STORE = Symbol("VOCAB_STORE");
