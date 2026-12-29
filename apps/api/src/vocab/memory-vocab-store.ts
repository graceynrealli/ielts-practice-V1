import { randomUUID } from "node:crypto";
import type { VocabLevel } from "@ielts/shared";
import type { MemoryCmsStore } from "../cms/memory-cms-store";
import type { MemoryStore } from "../store/memory-store";
import { vocabAudit, type NewVocabRow, type VocabAction, type VocabExpected, type VocabFilter, type VocabPatch, type VocabRow, type VocabStore } from "./vocab-store";

const matches = (row: VocabRow, { q, level, topic, status, unreviewed }: VocabFilter): boolean => {
  const needle = q?.toLowerCase();
  return (
    (!needle || row.word.toLowerCase().includes(needle) || row.meaningVi.toLowerCase().includes(needle)) &&
    (!level || row.level === level) &&
    (!topic || row.topic === topic) &&
    (!status || row.status === status) &&
    (!unreviewed || row.reviewedBy === null)
  );
};

/** In-memory vocabulary for tests. */
export class MemoryVocabStore implements VocabStore {
  private rows: VocabRow[] = [];

  constructor(
    private readonly users: MemoryStore,
    private readonly cms: MemoryCmsStore,
  ) {}

  seed(rows: readonly VocabRow[]): void {
    this.rows = [...rows];
  }

  async list(filter: VocabFilter, { skip, take }: { skip: number; take: number }): Promise<{ rows: VocabRow[]; total: number }> {
    const found = this.rows.filter((row) => matches(row, filter)).sort((a, b) => a.level.localeCompare(b.level) || a.word.localeCompare(b.word));
    return { rows: found.slice(skip, skip + take), total: found.length };
  }

  async get(id: string): Promise<VocabRow | null> {
    return this.rows.find((row) => row.id === id) ?? null;
  }

  async create(word: NewVocabRow, actorId: string): Promise<{ row: VocabRow } | { existingId: string }> {
    const existing = this.rows.find((row) => row.word === word.word);
    if (existing) return { existingId: existing.id };
    const row: VocabRow = { ...word, id: randomUUID(), status: "draft", reviewedBy: null, rowVersion: 1, updatedAt: new Date() };
    this.rows.push(row);
    await this.cms.appendAudit(vocabAudit("vocab.create", actorId, null, row));
    return { row };
  }

  async change(id: string, expected: VocabExpected, patch: VocabPatch, actorId: string, action: VocabAction): Promise<VocabRow | null> {
    const index = this.rows.findIndex((row) => row.id === id);
    const before = this.rows[index];
    if (!before || before.rowVersion !== expected.rowVersion || !expected.statuses.includes(before.status)) return null;
    const after: VocabRow = { ...before, ...patch, rowVersion: before.rowVersion + 1, updatedAt: new Date() };
    this.rows[index] = after;
    await this.cms.appendAudit(vocabAudit(action, actorId, before, after));
    return after;
  }

  async countPublishedByLevel(): Promise<Partial<Record<VocabLevel, number>>> {
    const counts: Partial<Record<VocabLevel, number>> = {};
    for (const row of this.rows) if (row.status === "published") counts[row.level] = (counts[row.level] ?? 0) + 1;
    return counts;
  }

  async userNames(ids: readonly string[]): Promise<Map<string, string>> {
    return new Map([...this.users.users.values()].filter((user) => ids.includes(user.id)).map((user) => [user.id, user.name]));
  }
}
