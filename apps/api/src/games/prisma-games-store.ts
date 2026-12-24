import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { BAN_CHU_GAME, gameKindSchema, vocabLevelSchema, type GameWord } from "@ielts/shared";
import { z } from "zod";
import type { GamesStore, RoundCompletion, RoundRow } from "./games-store";

const idsSchema = z.array(z.string());
const storedGameSchema = z.union([gameKindSchema, z.literal(BAN_CHU_GAME)]);

const WORD_SELECT = { id: true, word: true, meaningVi: true, level: true, topicKey: true, exampleEn: true } as const;

const toWord = (r: { id: string; word: string; meaningVi: string; level: string; topicKey: string; exampleEn: string }): GameWord => ({
  id: r.id, word: r.word, meaningVi: r.meaningVi, level: vocabLevelSchema.parse(r.level), topic: r.topicKey, exampleEn: r.exampleEn,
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

  async createRound(row: Omit<RoundRow, "status" | "wordsDone" | "xpEarned" | "xpAwarded" | "reason" | "createdAt" | "completedAt">): Promise<void> {
    await this.db.gameRound.create({ data: { id: row.id, userId: row.userId, game: row.game, wordIds: row.wordIds, seed: row.seed } });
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

  private toRow(row: { id: string; userId: string; game: string; wordIds: unknown; seed: number; status: string; wordsDone: number; xpEarned: number; xpAwarded: number; reason: string | null; createdAt: Date; completedAt: Date | null }): RoundRow {
    return {
      id: row.id, userId: row.userId, game: storedGameSchema.parse(row.game), wordIds: idsSchema.parse(row.wordIds), seed: row.seed,
      status: row.status === "completed" ? "completed" : "started", wordsDone: row.wordsDone, xpEarned: row.xpEarned, xpAwarded: row.xpAwarded,
      reason: row.reason, createdAt: row.createdAt, completedAt: row.completedAt,
    };
  }
}
