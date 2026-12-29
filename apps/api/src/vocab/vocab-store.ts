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

/** The vocabulary table as the admin sees it; the games read it through GamesStore. */
export type VocabStore = {
  /** Sorted by level, then word. `total` counts every match, not just the page. */
  list(filter: VocabFilter, page: { skip: number; take: number }): Promise<{ rows: VocabRow[]; total: number }>;
  get(id: string): Promise<VocabRow | null>;
  countPublishedByLevel(): Promise<Partial<Record<VocabLevel, number>>>;
  /** Display names by user id; unknown ids are absent. */
  userNames(ids: readonly string[]): Promise<Map<string, string>>;
};

export const VOCAB_STORE = Symbol("VOCAB_STORE");
