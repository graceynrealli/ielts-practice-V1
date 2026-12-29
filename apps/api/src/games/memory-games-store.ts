import { GHEPCHU_RULES, type GameWord } from "@ielts/shared";
import type { GamesStore, HintWallet, NewRound, RoundCompletion, RoundContext, RoundMutation, RoundRow, FinishedRound } from "./games-store";

/** In-memory store for tests. */
export class MemoryGamesStore implements GamesStore {
  private readonly rounds = new Map<string, RoundRow>();
  private readonly seen = new Map<string, Map<string, Date>>();

  private readonly wallets = new Map<string, HintWallet>();
  private readonly stars = new Map<string, Record<string, number>>();
  private readonly learned = new Map<string, Set<string>>();

  constructor(private readonly words: GameWord[]) {}

  private readonly hidden = new Set<string>();

  /** Takes a word out of new deals, as hiding it in /admin does; getWordsByIds still finds it. */
  hide(wordId: string): void {
    this.hidden.add(wordId);
  }

  async listPublishedWords(): Promise<GameWord[]> {
    return this.words.filter((w) => !this.hidden.has(w.id));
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

  async recordFinished(row: FinishedRound, since: Date, award: (xpToday: number) => number): Promise<{ xpAwarded: number; xpToday: number }> {
    const before = this.rounds.get(row.id);
    if (before) return { xpAwarded: before.xpAwarded, xpToday: this.xpSince(row.userId, since) };
    const xpAwarded = award(this.xpSince(row.userId, since));
    this.rounds.set(row.id, { id: row.id, userId: row.userId, game: row.game, wordIds: row.wordIds, seed: 0, status: "completed", wordsDone: row.wordsDone, xpEarned: row.xpEarned, xpAwarded, reason: row.reason, createdAt: row.completedAt, completedAt: row.completedAt });
    return { xpAwarded, xpToday: this.xpSince(row.userId, since) };
  }

  async markLearned(userId: string, wordIds: readonly string[]): Promise<void> {
    this.learned.set(userId, new Set([...(this.learned.get(userId) ?? []), ...wordIds]));
  }

  /** For tests: all the XP a learner has. */
  async xpToday(userId: string): Promise<number> {
    return this.xpSince(userId, new Date(0));
  }

  /** For tests: XP the learner already won in another game. */
  giveXp(userId: string, xp: number, at: Date): void {
    this.rounds.set(`given-${userId}`, { id: `given-${userId}`, userId, game: "memory", wordIds: [], seed: 0, status: "completed", wordsDone: 0, xpEarned: xp, xpAwarded: xp, reason: null, createdAt: at, completedAt: at });
  }

  async createRound(row: NewRound): Promise<void> {
    this.rounds.set(row.id, { ...row, status: "started", wordsDone: 0, xpEarned: 0, xpAwarded: 0, reason: null, createdAt: new Date(), completedAt: null });
  }

  async getRound(userId: string, roundId: string): Promise<RoundRow | null> {
    const round = this.rounds.get(roundId);
    return round && round.userId === userId ? { ...round } : null;
  }

  async completeRound(userId: string, roundId: string, completion: RoundCompletion, since: Date, award: (xpToday: number) => number): Promise<{ round: RoundRow; xpToday: number } | null> {
    const round = this.rounds.get(roundId);
    if (!round || round.userId !== userId) return null;
    const xpOf = (): number => this.xpSince(userId, since);
    if (round.status === "completed") return { round: { ...round }, xpToday: xpOf() };
    const granted = award(xpOf());
    Object.assign(round, { status: "completed", wordsDone: completion.wordsDone, xpEarned: completion.xpEarned, xpAwarded: granted, reason: completion.reason, completedAt: completion.completedAt });
    return { round: { ...round }, xpToday: xpOf() };
  }

  async hintWallet(userId: string): Promise<HintWallet> {
    return this.wallets.get(userId) ?? { balance: GHEPCHU_RULES.hintStart, lastGift: null };
  }

  async mutateRound<T>(userId: string, roundId: string, since: Date, change: (context: RoundContext) => RoundMutation<T>): Promise<{ result: T; xpToday: number } | null> {
    const round = this.rounds.get(roundId);
    if (!round || round.userId !== userId) return null;
    const wallet = this.wallets.get(userId) ?? { balance: GHEPCHU_RULES.hintStart, lastGift: null };
    // No await between reading and writing: that is what makes this a transaction here.
    const mutation = change({ round: structuredClone(round), balance: wallet.balance, reviewRewarded: this.reviewRewarded(userId, round), xpToday: this.xpSince(userId, since) });
    round.state = structuredClone(mutation.state);
    if (mutation.balance !== undefined) this.wallets.set(userId, { ...wallet, balance: mutation.balance });
    if (mutation.learnedWordIds?.length) this.learned.set(userId, new Set([...(this.learned.get(userId) ?? []), ...mutation.learnedWordIds]));
    if (mutation.topicStars) {
      const { topic, stars } = mutation.topicStars;
      const mine = this.stars.get(userId) ?? {};
      this.stars.set(userId, { ...mine, [topic]: Math.max(mine[topic] ?? 0, stars) });
    }
    if (mutation.completion) {
      const { wordsDone, xpEarned, xpAwarded, reason, completedAt } = mutation.completion;
      Object.assign(round, { status: "completed", wordsDone, xpEarned, xpAwarded, reason, completedAt });
    }
    return { result: mutation.result, xpToday: this.xpSince(userId, since) };
  }

  async claimGift(userId: string, claim: (wallet: HintWallet) => HintWallet | null): Promise<HintWallet | null> {
    const next = claim(this.wallets.get(userId) ?? { balance: GHEPCHU_RULES.hintStart, lastGift: null });
    if (next) this.wallets.set(userId, next);
    return next;
  }

  async topicStars(userId: string): Promise<Record<string, number>> {
    return { ...(this.stars.get(userId) ?? {}) };
  }

  async learnedWordIds(userId: string): Promise<string[]> {
    return [...(this.learned.get(userId) ?? [])];
  }

  private xpSince(userId: string, since: Date): number {
    return [...this.rounds.values()].filter((r) => r.userId === userId && r.completedAt && r.completedAt >= since).reduce((sum, r) => sum + r.xpAwarded, 0);
  }

  private reviewRewarded(userId: string, round: RoundRow): boolean {
    const root = (round.state as { reviewOf?: string | null } | undefined)?.reviewOf;
    if (!root) return false;
    return [...this.rounds.values()].some((r) => {
      const state = r.state as { reviewOf?: string | null; reviewPaid?: boolean } | undefined;
      return r.userId === userId && state?.reviewOf === root && state.reviewPaid === true;
    });
  }
}
