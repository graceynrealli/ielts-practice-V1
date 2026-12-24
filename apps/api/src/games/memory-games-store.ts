import type { GameWord } from "@ielts/shared";
import type { GamesStore, RoundCompletion, RoundRow } from "./games-store";

/** In-memory store for tests. */
export class MemoryGamesStore implements GamesStore {
  private readonly rounds = new Map<string, RoundRow>();
  private readonly seen = new Map<string, Map<string, Date>>();

  constructor(private readonly words: GameWord[]) {}

  async listPublishedWords(): Promise<GameWord[]> {
    return [...this.words];
  }

  async getWordsByIds(ids: readonly string[]): Promise<GameWord[]> {
    return ids.flatMap((id) => this.words.filter((w) => w.id === id));
  }

  async recentWordIds(userId: string, limit: number): Promise<string[]> {
    const entries = [...(this.seen.get(userId) ?? new Map<string, Date>()).entries()].sort((a, b) => a[1].getTime() - b[1].getTime());
    return entries.slice(-limit).map(([id]) => id);
  }

  async markSeen(userId: string, wordIds: readonly string[], at: Date): Promise<void> {
    const map = this.seen.get(userId) ?? new Map<string, Date>();
    wordIds.forEach((id, index) => map.set(id, new Date(at.getTime() + index)));
    this.seen.set(userId, map);
  }

  async createRound(row: Omit<RoundRow, "status" | "wordsDone" | "xpEarned" | "xpAwarded" | "reason" | "createdAt" | "completedAt">): Promise<void> {
    this.rounds.set(row.id, { ...row, status: "started", wordsDone: 0, xpEarned: 0, xpAwarded: 0, reason: null, createdAt: new Date(), completedAt: null });
  }

  async getRound(userId: string, roundId: string): Promise<RoundRow | null> {
    const round = this.rounds.get(roundId);
    return round && round.userId === userId ? { ...round } : null;
  }

  async completeRound(userId: string, roundId: string, completion: RoundCompletion, since: Date, award: (xpToday: number) => number): Promise<{ round: RoundRow; xpToday: number } | null> {
    const round = this.rounds.get(roundId);
    if (!round || round.userId !== userId) return null;
    const xpOf = (): number => [...this.rounds.values()].filter((r) => r.userId === userId && r.completedAt && r.completedAt >= since).reduce((sum, r) => sum + r.xpAwarded, 0);
    if (round.status === "completed") return { round: { ...round }, xpToday: xpOf() };
    const granted = award(xpOf());
    Object.assign(round, { status: "completed", wordsDone: completion.wordsDone, xpEarned: completion.xpEarned, xpAwarded: granted, reason: completion.reason, completedAt: completion.completedAt });
    return { round: { ...round }, xpToday: xpOf() };
  }
}
