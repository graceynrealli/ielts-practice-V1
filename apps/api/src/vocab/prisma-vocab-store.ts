import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient, type VocabItem } from "@prisma/client";
import { vocabLevelSchema, vocabStatusSchema, type TopicInput, type VocabLevel } from "@ielts/shared";
import { topicAudit, vocabAudit, type NewVocabRow, type VocabAction, type VocabExpected, type VocabFilter, type VocabPatch, type VocabRow, type VocabStore } from "./vocab-store";

const withPrograms = { programs: { select: { programId: true }, orderBy: { programId: "asc" } } } satisfies Prisma.VocabItemInclude;

const toRow = (item: VocabItem & { programs: { programId: string }[] }): VocabRow => ({
  id: item.id,
  word: item.word,
  pos: item.pos,
  meaningVi: item.meaningVi,
  level: item.level === null ? null : vocabLevelSchema.parse(item.level),
  topic: item.topicKey,
  exampleEn: item.exampleEn,
  ipa: item.ipa,
  programIds: item.programs.map((p) => p.programId),
  status: vocabStatusSchema.parse(item.status),
  reviewedBy: item.reviewedBy,
  rowVersion: item.rowVersion,
  updatedAt: item.updatedAt,
});

const isDuplicate = (error: unknown): boolean => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

/** Prisma passes `%` and `_` through to LIKE, so the search text is escaped first. */
const literal = (text: string): string => text.replace(/[\\%_]/g, "\\$&");

const where = ({ q, level, topic, status, unreviewed, program }: VocabFilter): Prisma.VocabItemWhereInput => {
  const contains = q ? { contains: literal(q), mode: "insensitive" as const } : null;
  return {
    ...(contains ? { OR: [{ word: contains }, { meaningVi: contains }] } : {}),
    ...(level ? { level } : {}),
    ...(topic ? { topicKey: topic } : {}),
    ...(status ? { status } : {}),
    ...(unreviewed ? { reviewedBy: null } : {}),
    ...(program ? { programs: { some: { programId: program } } } : {}),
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
      this.db.vocabItem.findMany({ where: condition, orderBy: [{ level: "asc" }, { word: "asc" }], include: withPrograms, ...page }),
      this.db.vocabItem.count({ where: condition }),
    ]);
    return { rows: items.map(toRow), total };
  }

  async get(id: string): Promise<VocabRow | null> {
    const item = await this.db.vocabItem.findUnique({ where: { id }, include: withPrograms });
    return item ? toRow(item) : null;
  }

  async create({ topic, programIds, ...word }: NewVocabRow, actorId: string): Promise<{ row: VocabRow } | { existingId: string }> {
    try {
      return await this.db.$transaction(async (tx) => {
        const programs = { create: programIds.map((programId) => ({ programId })) };
        const row = toRow(await tx.vocabItem.create({ data: { ...word, topicKey: topic, wordLength: word.word.length, status: "draft", programs }, include: withPrograms }));
        await tx.auditLog.create({ data: vocabAudit("vocab.create", actorId, null, row) });
        return { row };
      });
    } catch (error) {
      // The unique index on `word` decides, so two requests at once cannot both create it.
      const existing = isDuplicate(error) ? await this.db.vocabItem.findUnique({ where: { word: word.word }, select: { id: true } }) : null;
      if (!existing) throw error;
      return { existingId: existing.id };
    }
  }

  async change(id: string, expected: VocabExpected, { topic, programIds, ...patch }: VocabPatch, actorId: string, action: VocabAction): Promise<VocabRow | null> {
    return this.db.$transaction(async (tx) => {
      // Read for the audit row only; the write below carries the checks.
      const found = await tx.vocabItem.findUnique({ where: { id }, include: withPrograms });
      if (!found || found.rowVersion !== expected.rowVersion) return null;
      const { count } = await tx.vocabItem.updateMany({
        where: { id, rowVersion: expected.rowVersion, status: { in: [...expected.statuses] } },
        data: { ...patch, ...(topic !== undefined ? { topicKey: topic } : {}), rowVersion: { increment: 1 } },
      });
      if (count === 0) return null;
      if (programIds) {
        await tx.vocabItemProgram.deleteMany({ where: { vocabId: id } });
        await tx.vocabItemProgram.createMany({ data: programIds.map((programId) => ({ vocabId: id, programId })) });
      }
      const after = toRow(await tx.vocabItem.findUniqueOrThrow({ where: { id }, include: withPrograms }));
      await tx.auditLog.create({ data: vocabAudit(action, actorId, toRow(found), after) });
      return after;
    });
  }

  async existingWords(words: readonly string[]): Promise<Set<string>> {
    const found = await this.db.vocabItem.findMany({ where: { word: { in: [...words] } }, select: { word: true } });
    return new Set(found.map((item) => item.word));
  }

  async topics(): Promise<{ rowVersion: number; topics: TopicInput[] }> {
    const [list, topics] = await Promise.all([
      this.db.topicList.findUniqueOrThrow({ where: { id: 1 } }),
      this.db.topic.findMany({ orderBy: [{ sortOrder: "asc" }, { key: "asc" }], select: { key: true, name: true } }),
    ]);
    return { rowVersion: list.rowVersion, topics };
  }

  async saveTopics(rowVersion: number, topics: readonly TopicInput[], actorId: string): Promise<boolean> {
    return this.db.$transaction(async (tx) => {
      const { count } = await tx.topicList.updateMany({ where: { id: 1, rowVersion }, data: { rowVersion: { increment: 1 } } });
      if (count === 0) return false;
      await tx.topic.deleteMany();
      await tx.topic.createMany({ data: topics.map(({ key, name }, index) => ({ key, name, sortOrder: index + 1 })) });
      await tx.auditLog.create({ data: topicAudit(actorId, topics) });
      return true;
    });
  }

  async countByTopic(): Promise<Map<string, number>> {
    const groups = await this.db.vocabItem.groupBy({ by: ["topicKey"], _count: { _all: true } });
    return new Map(groups.flatMap((g) => (g.topicKey === null ? [] : [[g.topicKey, g._count._all] as const])));
  }

  async countPublishedByLevel(): Promise<Partial<Record<VocabLevel, number>>> {
    const groups = await this.db.vocabItem.groupBy({ by: ["level"], where: { status: "published" }, _count: { _all: true } });
    return Object.fromEntries(groups.flatMap((group) => (group.level === null ? [] : [[vocabLevelSchema.parse(group.level), group._count._all]])));
  }

  async userNames(ids: readonly string[]): Promise<Map<string, string>> {
    const users = await this.db.user.findMany({ where: { id: { in: [...ids] } }, select: { id: true, name: true } });
    return new Map(users.map((user) => [user.id, user.name]));
  }
}
