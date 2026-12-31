import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { BAN_CHU_GAME, DUEL_STORED_GAME, GHEPCHU_RULES, gameKindSchema, vocabLevelSchema, type GameWord } from "@ielts/shared";
import { z } from "zod";
import type { FinishedRound, GamesStore, HintWallet, NewRound, RoundCompletion, RoundContext, RoundMutation, RoundRow, XpContext, XpDay, XpGrant } from "./games-store";

const idsSchema = z.array(z.string());
const storedGameSchema = z.union([gameKindSchema, z.literal(BAN_CHU_GAME), z.nativeEnum(DUEL_STORED_GAME)]);

const WORD_SELECT = { id: true, word: true, meaningVi: true, level: true, topicKey: true, exampleEn: true, pos: true } as const;

/** Only published words are dealt, and the database keeps those filled in. */
const toWord = (r: { id: string; word: string; meaningVi: string; level: string | null; topicKey: string | null; exampleEn: string; pos: string | null }): GameWord => ({
  id: r.id, word: r.word, meaningVi: r.meaningVi, level: vocabLevelSchema.parse(r.level), exampleEn: r.exampleEn,
  ...(r.topicKey ? { topic: r.topicKey } : {}), ...(r.pos ? { pos: r.pos } : {}),
});

const xpColumns = ({ xpAwarded, xpBonus, bonusInCap, claimsBonus }: XpGrant, day: XpDay) => ({ xpAwarded, xpBonus, bonusInCap, bonusDay: claimsBonus ? day.bonusDay : null });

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
    // A word hidden since its round was dealt may have lost its level meanwhile.
    return ids.flatMap((id) => rows.filter((r) => r.id === id && r.level !== null)).map(toWord);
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

  async completeRound(userId: string, roundId: string, completion: RoundCompletion, day: XpDay, grant: (context: XpContext) => XpGrant): Promise<{ round: RoundRow; xpToday: number } | null> {
    return this.db.$transaction(async (tx) => {
      // Lock the user's rounds so two requests cannot both pass the daily cap or take the bonus.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
      const row = await tx.gameRound.findFirst({ where: { id: roundId, userId } });
      if (!row) return null;
      if (row.status === "completed") return { round: this.toRow(row), xpToday: await this.cappedSince(tx, userId, day.since) };
      const granted = grant(await this.xpContext(tx, userId, day));
      const saved = await tx.gameRound.update({
        where: { id: roundId },
        data: { status: "completed", wordsDone: completion.wordsDone, moves: completion.moves, durationMs: completion.durationMs, xpEarned: completion.xpEarned, ...xpColumns(granted, day), reason: completion.reason, completedAt: completion.completedAt },
      });
      return { round: this.toRow(saved), xpToday: await this.cappedSince(tx, userId, day.since) };
    });
  }

  async recordFinished({ completedAt, ...row }: FinishedRound, day: XpDay, grant: (context: XpContext) => XpGrant): Promise<{ xpAwarded: number; xpBonus: number; xpToday: number }> {
    return this.db.$transaction(async (tx) => {
      // The same lock as the other games, so the daily cap holds across all of them.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${row.userId} FOR UPDATE`;
      const before = await tx.gameRound.findUnique({ where: { id: row.id } });
      if (before) return { xpAwarded: before.xpAwarded, xpBonus: before.xpBonus, xpToday: await this.cappedSince(tx, row.userId, day.since) };
      const columns = xpColumns(grant(await this.xpContext(tx, row.userId, day)), day);
      await tx.gameRound.create({ data: { ...row, seed: 0, status: "completed", ...columns, completedAt } });
      return { xpAwarded: columns.xpAwarded, xpBonus: columns.xpBonus, xpToday: await this.cappedSince(tx, row.userId, day.since) };
    });
  }

  async hasBonusOn(userId: string, bonusDay: string): Promise<boolean> {
    return this.claimed(this.db, userId, bonusDay);
  }

  private async claimed(db: Prisma.TransactionClient, userId: string, bonusDay: string): Promise<boolean> {
    return (await db.gameRound.findFirst({ where: { userId, bonusDay }, select: { id: true } })) !== null;
  }

  /** XP that counts toward the cap: every ván's XP and the bonuses given inside the cap. */
  private async cappedSince(db: Prisma.TransactionClient, userId: string, since: Date): Promise<number> {
    const where = { userId, completedAt: { gte: since } };
    const awarded = await db.gameRound.aggregate({ where, _sum: { xpAwarded: true } });
    const bonus = await db.gameRound.aggregate({ where: { ...where, bonusInCap: true }, _sum: { xpBonus: true } });
    return (awarded._sum.xpAwarded ?? 0) + (bonus._sum.xpBonus ?? 0);
  }

  private async xpContext(db: Prisma.TransactionClient, userId: string, day: XpDay): Promise<XpContext> {
    return { cappedToday: await this.cappedSince(db, userId, day.since), bonusClaimed: await this.claimed(db, userId, day.bonusDay) };
  }

  async markLearned(userId: string, wordIds: readonly string[]): Promise<void> {
    await this.db.gameWordLearned.createMany({ data: wordIds.map((wordId) => ({ userId, wordId })), skipDuplicates: true });
  }

  async hintWallet(userId: string): Promise<HintWallet> {
    return this.walletOf(this.db, userId);
  }

  async mutateRound<T>(userId: string, roundId: string, day: XpDay, change: (context: RoundContext) => RoundMutation<T>): Promise<{ result: T; xpToday: number } | null> {
    return this.db.$transaction(async (tx) => {
      // One request per learner at a time: hints cannot be spent twice, nor the daily cap passed.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
      const row = await tx.gameRound.findFirst({ where: { id: roundId, userId } });
      if (!row) return null;
      const wallet = await this.walletOf(tx, userId);
      const root = (row.state as { reviewOf?: string | null } | null)?.reviewOf;
      const paid = root
        ? await tx.gameRound.findFirst({ where: { userId, game: "ghepchu", AND: [{ state: { path: ["reviewOf"], equals: root } }, { state: { path: ["reviewPaid"], equals: true } }] }, select: { id: true } })
        : null;
      const mutation = change({ round: this.toRow(row), balance: wallet.balance, reviewRewarded: paid !== null, ...(await this.xpContext(tx, userId, day)) });
      await tx.gameRound.update({
        where: { id: roundId },
        data: {
          state: mutation.state as Prisma.InputJsonValue,
          ...(mutation.completion ? {
            status: "completed", wordsDone: mutation.completion.wordsDone, moves: mutation.completion.moves, durationMs: mutation.completion.durationMs,
            xpEarned: mutation.completion.xpEarned, ...xpColumns(mutation.completion, day), reason: mutation.completion.reason, completedAt: mutation.completion.completedAt,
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
      return { result: mutation.result, xpToday: await this.cappedSince(tx, userId, day.since) };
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

  private toRow(row: { id: string; userId: string; game: string; wordIds: unknown; seed: number; status: string; wordsDone: number; xpEarned: number; xpAwarded: number; xpBonus: number; reason: string | null; createdAt: Date; completedAt: Date | null; state: unknown }): RoundRow {
    return {
      id: row.id, userId: row.userId, game: storedGameSchema.parse(row.game), wordIds: idsSchema.parse(row.wordIds), seed: row.seed,
      status: row.status === "completed" ? "completed" : "started", wordsDone: row.wordsDone, xpEarned: row.xpEarned, xpAwarded: row.xpAwarded, xpBonus: row.xpBonus,
      reason: row.reason, createdAt: row.createdAt, completedAt: row.completedAt, state: row.state,
    };
  }
}
