import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient, type VocabItem } from "@prisma/client";
import { vocabLevelSchema, vocabStatusSchema, type VocabLevel } from "@ielts/shared";
import type { VocabFilter, VocabRow, VocabStore } from "./vocab-store";

const toRow = (item: VocabItem): VocabRow => ({
  id: item.id,
  word: item.word,
  pos: item.pos,
  meaningVi: item.meaningVi,
  level: vocabLevelSchema.parse(item.level),
  topic: item.topicKey,
  exampleEn: item.exampleEn,
  status: vocabStatusSchema.parse(item.status),
  reviewedBy: item.reviewedBy,
  rowVersion: item.rowVersion,
  updatedAt: item.updatedAt,
});

/** Prisma passes `%` and `_` through to LIKE, so the search text is escaped first. */
const literal = (text: string): string => text.replace(/[\\%_]/g, "\\$&");

const where = ({ q, level, topic, status, unreviewed }: VocabFilter): Prisma.VocabItemWhereInput => {
  const contains = q ? { contains: literal(q), mode: "insensitive" as const } : null;
  return {
    ...(contains ? { OR: [{ word: contains }, { meaningVi: contains }] } : {}),
    ...(level ? { level } : {}),
    ...(topic ? { topicKey: topic } : {}),
    ...(status ? { status } : {}),
    ...(unreviewed ? { reviewedBy: null } : {}),
  };
};

@Injectable()
export class PrismaVocabStore implements VocabStore, OnModuleDestroy {
  private readonly db = new PrismaClient();

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
  }

  async list(filter: VocabFilter, page: { skip: number; take: number }): Promise<{ rows: VocabRow[]; total: number }> {
    const condition = where(filter);
    const [items, total] = await Promise.all([
      this.db.vocabItem.findMany({ where: condition, orderBy: [{ level: "asc" }, { word: "asc" }], ...page }),
      this.db.vocabItem.count({ where: condition }),
    ]);
    return { rows: items.map(toRow), total };
  }

  async get(id: string): Promise<VocabRow | null> {
    const item = await this.db.vocabItem.findUnique({ where: { id } });
    return item ? toRow(item) : null;
  }

  async countPublishedByLevel(): Promise<Partial<Record<VocabLevel, number>>> {
    const groups = await this.db.vocabItem.groupBy({ by: ["level"], where: { status: "published" }, _count: { _all: true } });
    return Object.fromEntries(groups.map((group) => [vocabLevelSchema.parse(group.level), group._count._all]));
  }

  async userNames(ids: readonly string[]): Promise<Map<string, string>> {
    const users = await this.db.user.findMany({ where: { id: { in: [...ids] } }, select: { id: true, name: true } });
    return new Map(users.map((user) => [user.id, user.name]));
  }
}
