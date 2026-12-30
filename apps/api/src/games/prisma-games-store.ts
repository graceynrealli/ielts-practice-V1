import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { BAN_CHU_GAME, DUEL_STORED_GAME, GHEPCHU_RULES, gameKindSchema, vocabLevelSchema, type GameWord } from "@ielts/shared";
import { z } from "zod";
import type { FinishedRound, GamesStore, HintWallet, NewRound, RoundCompletion, RoundContext, RoundMutation, RoundRow } from "./games-store";

const idsSchema = z.array(z.string());
const storedGameSchema = z.union([gameKindSchema, z.literal(BAN_CHU_GAME), z.nativeEnum(DUEL_STORED_GAME)]);

const WORD_SELECT = { id: true, word: true, meaningVi: true, level: true, topicKey: true, exampleEn: true, pos: true } as const;

const toWord = (r: { id: string; word: string; meaningVi: string; level: string; topicKey: string; exampleEn: string; pos: string }): GameWord => ({
  id: r.id, word: r.word, meaningVi: r.meaningVi, level: vocabLevelSchema.parse(r.level), topic: r.topicKey, exampleEn: r.exampleEn, pos: r.pos,
});

@Injectable()
export class PrismaGamesStore implements GamesStore, OnModuleDestroy {
  private readonly db = new PrismaClient();

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
  }

  async listPublishedWords(): Promise<GameWord[]> {
    return (await this.db.vocabItem.findMany({ where: { status: "published" }, select: WORD_SELECT })).map(toWord);
  }

  async getWordsByIds(ids: readonly string[]): Promise<GameWord[]> {
    const rows = await this.db.vocabItem.findMany({ where: { id: { in: [...ids] } }, select: WORD_SELECT });
    return ids.flatMap((id) => rows.filter((r) => r.id === id)).map(toWord);
  }

  async recentWordIds(userId: string, limit: number): Promise<string[]> {
    const rows = await this.db.gameWordSeen.findMany({ where: { userId }, orderBy: { seenAt: "desc" }, take: limit });
    return rows.reverse().map((r) => r.wordId);
  }

  async markSeen(userId: string, wordIds: readonly string[], at: Date): Promise<void> {
    await this.db.$transaction(
      wordIds.map((wordId, index) => {
        const seenAt = new Date(at.getTime() + index);
        return this.db.gameWordSeen.upsert({ where: { userId_wordId: { userId, wordId } }, create: { userId, wordId, seenAt }, update: { seenAt } });
      }),
    );
  }

  async createRound(row: NewRound): Promise<void> {
    await this.db.gameRound.create({ data: { id: row.id, userId: row.userId, game: row.game, wordIds: row.wordIds, seed: row.seed, ...(row.state ? { state: row.state as Prisma.InputJsonValue } : {}) } });
  }

  async getRound(userId: string, roundId: string): Promise<RoundRow | null> {
    const row = await this.db.gameRound.findFirst({ where: { id: roundId, userId } });
    return row ? this.toRow(row) : null;
  }

  async completeRound(userId: string, roundId: string, completion: RoundCompletion, since: Date, award: (xpToday: number) => number): Promise<{ round: RoundRow; xpToday: number } | null> {
    return this.db.$transaction(async (tx) => {
      // Lock the user's rounds so two requests cannot both pass the daily cap.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
      const row = await tx.gameRound.findFirst({ where: { id: roundId, userId } });
      if (!row) return null;
      const todayOf = async (): Promise<number> => (await tx.gameRound.aggregate({ where: { userId, completedAt: { gte: since } }, _sum: { xpAwarded: true } }))._sum.xpAwarded ?? 0;
      if (row.status === "completed") return { round: this.toRow(row), xpToday: await todayOf() };
      const granted = award(await todayOf());
      const saved = await tx.gameRound.update({
        where: { id: roundId },
        data: { status: "completed", wordsDone: completion.wordsDone, moves: completion.moves, durationMs: completion.durationMs, xpEarned: completion.xpEarned, xpAwarded: granted, reason: completion.reason, completedAt: completion.completedAt },
      });
      return { round: this.toRow(saved), xpToday: await todayOf() };
    });
  }

  async recordFinished({ completedAt, ...row }: FinishedRound, since: Date, award: (xpToday: number) => number): Promise<{ xpAwarded: number; xpToday: number }> {
    return this.db.$transaction(async (tx) => {
      // The same lock as the other games, so the daily cap holds across all of them.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${row.userId} FOR UPDATE`;
      const todayOf = async (): Promise<number> => (await tx.gameRound.aggregate({ where: { userId: row.userId, completedAt: { gte: since } }, _sum: { xpAwarded: true } }))._sum.xpAwarded ?? 0;
      const before = await tx.gameRound.findUnique({ where: { id: row.id } });
      if (before) return { xpAwarded: before.xpAwarded, xpToday: await todayOf() };
      const xpAwarded = award(await todayOf());
      await tx.gameRound.create({ data: { ...row, seed: 0, status: "completed", xpAwarded, completedAt } });
      return { xpAwarded, xpToday: await todayOf() };
    });
  }

  async markLearned(userId: string, wordIds: readonly string[]): Promise<void> {
    await this.db.gameWordLearned.createMany({ data: wordIds.map((wordId) => ({ userId, wordId })), skipDuplicates: true });
  }

  async hintWallet(userId: string): Promise<HintWallet> {
    return this.walletOf(this.db, userId);
  }

  async mutateRound<T>(userId: string, roundId: string, since: Date, change: (context: RoundContext) => RoundMutation<T>): Promise<{ result: T; xpToday: number } | null> {
    return this.db.$transaction(async (tx) => {
      // One request per learner at a time: hints cannot be spent twice, nor the daily cap passed.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
      const row = await tx.gameRound.findFirst({ where: { id: roundId, userId } });
      if (!row) return null;
      const todayOf = async (): Promise<number> => (await tx.gameRound.aggregate({ where: { userId, completedAt: { gte: since } }, _sum: { xpAwarded: true } }))._sum.xpAwarded ?? 0;
      const wallet = await this.walletOf(tx, userId);
      const root = (row.state as { reviewOf?: string | null } | null)?.reviewOf;
      const paid = root
        ? await tx.gameRound.findFirst({ where: { userId, game: "ghepchu", AND: [{ state: { path: ["reviewOf"], equals: root } }, { state: { path: ["reviewPaid"], equals: true } }] }, select: { id: true } })
        : null;
      const mutation = change({ round: this.toRow(row), balance: wallet.balance, reviewRewarded: paid !== null, xpToday: await todayOf() });
      await tx.gameRound.update({
        where: { id: roundId },
        data: {
          state: mutation.state as Prisma.InputJsonValue,
          ...(mutation.completion ? {
            status: "completed", wordsDone: mutation.completion.wordsDone, moves: mutation.completion.moves, durationMs: mutation.completion.durationMs,
            xpEarned: mutation.completion.xpEarned, xpAwarded: mutation.completion.xpAwarded, reason: mutation.completion.reason, completedAt: mutation.completion.completedAt,
          } : {}),
        },
      });
      if (mutation.balance !== undefined && mutation.balance !== wallet.balance) {
        await tx.gameHintWallet.upsert({ where: { userId }, create: { userId, balance: mutation.balance }, update: { balance: mutation.balance } });
      }
      if (mutation.learnedWordIds?.length) await tx.gameWordLearned.createMany({ data: mutation.learnedWordIds.map((wordId) => ({ userId, wordId })), skipDuplicates: true });
      if (mutation.topicStars) {
        const { topic, stars } = mutation.topicStars;
        const key = { userId_topicKey: { userId, topicKey: topic } };
        const before = await tx.gameTopicStars.findUnique({ where: key });
        if (!before) await tx.gameTopicStars.create({ data: { userId, topicKey: topic, stars } });
        else if (before.stars < stars) await tx.gameTopicStars.update({ where: key, data: { stars } });
      }
      return { result: mutation.result, xpToday: await todayOf() };
    });
  }

  async claimGift(userId: string, claim: (wallet: HintWallet) => HintWallet | null): Promise<HintWallet | null> {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
      const next = claim(await this.walletOf(tx, userId));
      if (!next) return null;
      const data = { balance: next.balance, lastGiftAt: next.lastGift?.at ?? null, lastGiftDay: next.lastGift?.day ?? null };
      await tx.gameHintWallet.upsert({ where: { userId }, create: { userId, ...data }, update: data });
      return next;
    });
  }

  async topicStars(userId: string): Promise<Record<string, number>> {
    return Object.fromEntries((await this.db.gameTopicStars.findMany({ where: { userId } })).map((r) => [r.topicKey, r.stars]));
  }

  async learnedWordIds(userId: string): Promise<string[]> {
    return (await this.db.gameWordLearned.findMany({ where: { userId }, select: { wordId: true } })).map((r) => r.wordId);
  }

  private async walletOf(db: Prisma.TransactionClient, userId: string): Promise<HintWallet> {
    const row = await db.gameHintWallet.findUnique({ where: { userId } });
    if (!row) return { balance: GHEPCHU_RULES.hintStart, lastGift: null };
    return { balance: row.balance, lastGift: row.lastGiftAt && row.lastGiftDay !== null ? { at: row.lastGiftAt, day: row.lastGiftDay } : null };
  }

  private toRow(row: { id: string; userId: string; game: string; wordIds: unknown; seed: number; status: string; wordsDone: number; xpEarned: number; xpAwarded: number; reason: string | null; createdAt: Date; completedAt: Date | null; state: unknown }): RoundRow {
    return {
      id: row.id, userId: row.userId, game: storedGameSchema.parse(row.game), wordIds: idsSchema.parse(row.wordIds), seed: row.seed,
      status: row.status === "completed" ? "completed" : "started", wordsDone: row.wordsDone, xpEarned: row.xpEarned, xpAwarded: row.xpAwarded,
      reason: row.reason, createdAt: row.createdAt, completedAt: row.completedAt, state: row.state,
    };
  }
}
