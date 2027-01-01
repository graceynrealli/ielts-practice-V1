import type { AuditSearch } from "./cms-store";
import type { AdminUsersQuery } from "@ielts/shared";
import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { levelSchema, permissionSchema, versionStatusSchema, type Permission, type XpValues, type GameXpConfig } from "@ielts/shared";
import type { AdminUserRow, AuditInput, AuditRow, CmsStore, GameConfigRow, LessonRow, RoleRow, GameXpConfigRow, VersionPatch, VersionRow, NewVersion, XpConfigRow } from "./cms-store";
import { TRACKS, type LessonPlacement } from "../lessons/placements";

/** Placements the learner's tabs are made of. */
const tabPlacements = {
  programId: { in: [...TRACKS] },
  levelCode: { not: null },
  group: { program: { levelScaleId: "cefr" } },
} satisfies Prisma.ProgramUnitWhereInput;

/** Moves a lesson in the tab programs; see `CmsStore.placeLesson`. */
const place = async (tx: Prisma.TransactionClient, lessonId: string, { level, order, tracks }: Pick<LessonRow, "level" | "order" | "tracks">): Promise<void> => {
  const rank = levelSchema.options.findIndex((option) => option === level);
  // A level outside CEFR has no group to go to (only broken legacy data).
  const placed = rank < 0 ? [] : TRACKS.filter((track) => tracks.includes(track));
  await tx.programUnit.deleteMany({ where: { lessonId, programId: { in: TRACKS.filter((track) => !placed.includes(track)) } } });
  for (const programId of placed) {
    const found = await tx.programUnit.findUnique({ where: { programId_lessonId: { programId, lessonId } } });
    // IELTS groups are skills, not levels, so a lesson keeps its group there whatever its level.
    if (found && (programId === "ielts" || found.levelCode === level)) {
      await tx.programUnit.update({ where: { id: found.id }, data: { levelCode: level, position: order } });
      continue;
    }
    const code = programId === "ielts" ? "chung" : level.toLowerCase();
    const group = await tx.programGroup.upsert({
      where: { programId_code: { programId, code } },
      create: { programId, code, name: programId === "ielts" ? "Chung" : level, sortOrder: rank + 1 },
      update: {},
    });
    const data = { groupId: group.id, levelCode: level, position: order };
    await tx.programUnit.upsert({ where: { programId_lessonId: { programId, lessonId } }, create: { programId, lessonId, ...data }, update: data });
  }
};

type LessonDb = { id: string; slug: string; level: string; order: number; tracks: string[]; publishedNumber: number | null; archivedAt: Date | null };
type VersionDb = { lessonId: string; number: number; status: string; content: Prisma.JsonValue; rowVersion: number; authorId: string | null; editorIds: string[]; updatedAt: Date; publishedAt: Date | null };
type RoleDb = { id: string; key: string | null; name: string; permissions: string[] };

const toLesson = (l: LessonDb): LessonRow => ({
  id: l.id, slug: l.slug, level: l.level, order: l.order, tracks: l.tracks,
  publishedNumber: l.publishedNumber, archived: l.archivedAt !== null,
});
const toVersion = (v: VersionDb): VersionRow => ({
  lessonId: v.lessonId, number: v.number, status: versionStatusSchema.parse(v.status), content: v.content,
  rowVersion: v.rowVersion, authorId: v.authorId, editorIds: v.editorIds, updatedAt: v.updatedAt, publishedAt: v.publishedAt,
});
const toPermissions = (values: string[]): Permission[] =>
  values.flatMap((p) => {
    const parsed = permissionSchema.safeParse(p);
    return parsed.success ? [parsed.data] : [];
  });
const toRole = (r: RoleDb): RoleRow => ({ id: r.id, key: r.key, name: r.name, permissions: toPermissions(r.permissions) });
const toDetail = (value: Prisma.JsonValue | null): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
const toXpConfig = (r: { easyXp: number; mediumXp: number; hardXp: number; rowVersion: number; updatedBy: string | null; updatedAt: Date }): XpConfigRow => ({
  easy: r.easyXp, medium: r.mediumXp, hard: r.hardXp, rowVersion: r.rowVersion, updatedBy: r.updatedBy, updatedAt: r.updatedAt,
});
const asJson = (value: unknown): Prisma.InputJsonValue => value as Prisma.InputJsonValue;

const auditData = (entry: AuditInput): Prisma.AuditLogUncheckedCreateInput => ({
  actorId: entry.actorId, action: entry.action, entity: entry.entity, entityId: entry.entityId,
  ...(entry.detail ? { detail: asJson(entry.detail) } : {}),
});

@Injectable()
export class PrismaCmsStore implements CmsStore, OnModuleDestroy {
  private readonly db = new PrismaClient();

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
  }

  async listLessons(): Promise<LessonRow[]> {
    return (await this.db.lesson.findMany()).map(toLesson);
  }
  async getLesson(id: string): Promise<LessonRow | null> {
    const l = await this.db.lesson.findUnique({ where: { id } });
    return l ? toLesson(l) : null;
  }
  async insertLesson(lesson: Omit<LessonRow, "publishedNumber" | "archived">): Promise<void> {
    await this.db.$transaction(async (tx) => {
      await tx.lesson.create({ data: lesson });
      await place(tx, lesson.id, lesson);
    });
  }
  async placeLesson(id: string, at: Pick<LessonRow, "level" | "order" | "tracks">): Promise<void> {
    await this.db.$transaction((tx) => place(tx, id, at));
  }
  async listPlacements(): Promise<LessonPlacement[]> {
    const rows = await this.db.programUnit.findMany({
      where: { lessonId: { not: null }, ...tabPlacements },
      select: { lessonId: true, programId: true, levelCode: true, position: true },
    });
    return rows.flatMap((row) => {
      const track = TRACKS.find((t) => t === row.programId);
      const level = levelSchema.safeParse(row.levelCode);
      return track && level.success && row.lessonId ? [{ lessonId: row.lessonId, track, level: level.data, position: row.position }] : [];
    });
  }
  async updateLessonMeta(id: string, meta: Pick<LessonRow, "slug" | "level" | "order" | "tracks">): Promise<void> {
    await this.db.lesson.update({ where: { id }, data: meta });
  }
  async setArchived(id: string, archived: boolean): Promise<void> {
    await this.db.lesson.update({ where: { id }, data: { archivedAt: archived ? new Date() : null } });
  }

  async listVersions(lessonId: string): Promise<VersionRow[]> {
    return (await this.db.lessonVersion.findMany({ where: { lessonId }, orderBy: { number: "asc" } })).map(toVersion);
  }
  async getVersion(lessonId: string, number: number): Promise<VersionRow | null> {
    const v = await this.db.lessonVersion.findUnique({ where: { lessonId_number: { lessonId, number } } });
    return v ? toVersion(v) : null;
  }
  async insertVersion(v: NewVersion): Promise<VersionRow> {
    return this.db.$transaction(async (tx) => {
      const last = await tx.lessonVersion.aggregate({ where: { lessonId: v.lessonId }, _max: { number: true } });
      const row = await tx.lessonVersion.create({
        data: { lessonId: v.lessonId, number: (last._max.number ?? 0) + 1, status: v.status, content: asJson(v.content), authorId: v.authorId, editorIds: v.editorIds ?? [] },
      });
      return toVersion(row);
    });
  }
  async updateVersion(lessonId: string, number: number, expected: number, patch: VersionPatch, authorId: string | null): Promise<VersionRow | null> {
    const data: Prisma.LessonVersionUpdateManyMutationInput = { rowVersion: { increment: 1 }, updatedAt: new Date() };
    if (patch.status !== undefined) data.status = patch.status;
    if (patch.content !== undefined) data.content = asJson(patch.content);
    if (patch.publishedAt !== undefined) data.publishedAt = patch.publishedAt;
    if (authorId !== null) data.authorId = authorId;
    const where: Prisma.LessonVersionWhereInput = { lessonId, number, rowVersion: expected, status: { in: ["draft", "in_review"] } };
    const { editorId } = patch;
    let count = 0;
    if (editorId !== undefined) {
      // A new editor is appended by the same statement that saves; one already listed falls through to the plain write.
      count = (await this.db.lessonVersion.updateMany({ where: { ...where, NOT: { editorIds: { has: editorId } } }, data: { ...data, editorIds: { push: editorId } } })).count;
    }
    if (count === 0) {
      const listed: Prisma.LessonVersionWhereInput = editorId === undefined ? where : { ...where, editorIds: { has: editorId } };
      count = (await this.db.lessonVersion.updateMany({ where: listed, data })).count;
    }
    if (count === 0) return null;
    return this.getVersion(lessonId, number);
  }
  async publishVersion(lessonId: string, number: number, expected: number, at: Date): Promise<VersionRow | null> {
    return this.db.$transaction(async (tx) => {
      // Claim first: a concurrent save or publish changed rowVersion, and then nothing else may move.
      const claimed = await tx.lessonVersion.updateMany({
        where: { lessonId, number, rowVersion: expected, status: { not: "published" } },
        data: { status: "published", publishedAt: at, updatedAt: at, rowVersion: { increment: 1 } },
      });
      if (claimed.count === 0) return null;
      await tx.lessonVersion.updateMany({
        where: { lessonId, status: "published", number: { not: number } },
        data: { status: "superseded", rowVersion: { increment: 1 } },
      });
      const row = await tx.lessonVersion.findUniqueOrThrow({ where: { lessonId_number: { lessonId, number } } });
      await tx.lesson.update({ where: { id: lessonId }, data: { publishedNumber: number } });
      return toVersion(row);
    });
  }
  async listPublished(): Promise<unknown[]> {
    const lessons = await this.db.lesson.findMany({
      where: { archivedAt: null, publishedNumber: { not: null } },
      include: { versions: { where: { status: "published" } } },
    });
    return lessons.flatMap((l) => l.versions.filter((v) => v.number === l.publishedNumber).map((v) => v.content));
  }

  async publishedRevision(): Promise<string> {
    const lessons = await this.db.lesson.findMany({
      where: { archivedAt: null, publishedNumber: { not: null } },
      select: {
        id: true,
        publishedNumber: true,
        versions: { where: { status: "published" }, select: { rowVersion: true } },
        placements: { where: tabPlacements, select: { programId: true, levelCode: true, position: true }, orderBy: { programId: "asc" } },
      },
      orderBy: { id: "asc" },
    });
    return lessons
      .map((l) => `${l.id}:${l.publishedNumber}:${l.versions[0]?.rowVersion}:${l.placements.map((p) => `${p.programId}@${p.levelCode}/${p.position}`).join("|")}`)
      .join();
  }

  async listRoles(): Promise<RoleRow[]> {
    return (await this.db.role.findMany({ orderBy: { name: "asc" } })).map(toRole);
  }
  async getRole(id: string): Promise<RoleRow | null> {
    const r = await this.db.role.findUnique({ where: { id } });
    return r ? toRole(r) : null;
  }
  async findRoleByKey(key: string): Promise<RoleRow | null> {
    const r = await this.db.role.findUnique({ where: { key } });
    return r ? toRole(r) : null;
  }
  async createRole(role: { key?: string; name: string; permissions: Permission[] }): Promise<RoleRow> {
    return toRole(await this.db.role.create({ data: { key: role.key ?? null, name: role.name, permissions: role.permissions } }));
  }
  async updateRole(id: string, role: { name: string; permissions: Permission[] }): Promise<RoleRow | null> {
    try {
      return toRole(await this.db.role.update({ where: { id }, data: role }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return null;
      throw error;
    }
  }
  async listUsers(): Promise<AdminUserRow[]> {
    const users = await this.db.user.findMany({ include: { roles: true }, orderBy: { createdAt: "asc" } });
    return users.map((u) => ({ id: u.id, email: u.email, name: u.name, roleIds: u.roles.map((r) => r.roleId) }));
  }
  async searchUsers({ q, roleId, page }: AdminUsersQuery, pageSize: number) {
    const contains = { contains: q, mode: "insensitive" as const };
    const where = {
      ...(q === "" ? {} : { OR: [{ name: contains }, { email: contains }] }),
      ...(roleId ? { roles: { some: { roleId } } } : {}),
    };
    const [users, total] = await this.db.$transaction([
      this.db.user.findMany({ where, include: { roles: true }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], skip: (page - 1) * pageSize, take: pageSize }),
      this.db.user.count({ where }),
    ]);
    return { items: users.map((u) => ({ id: u.id, email: u.email, name: u.name, roleIds: u.roles.map((r) => r.roleId) })), total };
  }
  async setUserRoles(userId: string, roleIds: string[]): Promise<void> {
    await this.db.$transaction([
      this.db.userRole.deleteMany({ where: { userId } }),
      this.db.userRole.createMany({ data: roleIds.map((roleId) => ({ userId, roleId })) }),
    ]);
  }
  async addUserRole(userId: string, roleId: string): Promise<void> {
    await this.db.userRole.upsert({ where: { userId_roleId: { userId, roleId } }, update: {}, create: { userId, roleId } });
  }
  async permissionsOf(userId: string): Promise<Permission[]> {
    const rows = await this.db.userRole.findMany({ where: { userId }, include: { role: true } });
    return [...new Set(rows.flatMap((r) => toPermissions(r.role.permissions)))];
  }
  async roleKeysOf(userId: string): Promise<string[]> {
    const rows = await this.db.userRole.findMany({ where: { userId }, include: { role: true } });
    return rows.flatMap((r) => r.role.key ?? []);
  }
  async countUsersWithRole(roleId: string): Promise<number> {
    return this.db.userRole.count({ where: { roleId } });
  }

  async appendAudit(entry: AuditInput): Promise<void> {
    await this.db.auditLog.create({ data: auditData(entry) });
  }

  async getGameConfig(game: string): Promise<GameConfigRow | null> {
    return this.db.gameConfig.findUnique({ where: { game } });
  }
  async saveGameConfig(game: string, style: string, actorId: string, audit: AuditInput): Promise<GameConfigRow> {
    return this.db.$transaction(async (tx) => {
      const data = { style, updatedBy: actorId, updatedAt: new Date() };
      const row = await tx.gameConfig.upsert({ where: { game }, create: { game, ...data }, update: data });
      await tx.auditLog.create({ data: auditData(audit) });
      return row;
    });
  }

  async getXpConfig(): Promise<XpConfigRow> {
    const row = await this.db.xpConfig.findUnique({ where: { id: 1 } });
    if (!row) throw new Error("xp_config row is missing: run the migrations");
    return toXpConfig(row);
  }
  async updateXpConfig(expected: number, values: XpValues, actorId: string, audit: AuditInput): Promise<XpConfigRow | null> {
    return this.db.$transaction(async (tx) => {
      const claimed = await tx.xpConfig.updateMany({
        where: { id: 1, rowVersion: expected },
        data: { easyXp: values.easy, mediumXp: values.medium, hardXp: values.hard, rowVersion: { increment: 1 }, updatedBy: actorId, updatedAt: new Date() },
      });
      if (claimed.count === 0) return null;
      await tx.auditLog.create({ data: auditData(audit) });
      return toXpConfig(await tx.xpConfig.findUniqueOrThrow({ where: { id: 1 } }));
    });
  }

  async getGameXpConfig(): Promise<GameXpConfigRow | null> {
    const row = await this.db.gameXpConfig.findUnique({ where: { id: 1 } });
    return row && { config: row.config, rowVersion: row.rowVersion, updatedBy: row.updatedBy, updatedAt: row.updatedAt };
  }

  async updateGameXpConfig(expected: number, config: GameXpConfig, actorId: string, audit: AuditInput): Promise<GameXpConfigRow | null> {
    const data = { config, rowVersion: expected + 1, updatedBy: actorId, updatedAt: new Date() };
    const written = await this.db.$transaction(async (tx) => {
      // The first save creates the row; of two racing first saves one inserts nothing.
      const { count } = expected === 0
        ? await tx.gameXpConfig.createMany({ data: { id: 1, ...data }, skipDuplicates: true })
        : await tx.gameXpConfig.updateMany({ where: { id: 1, rowVersion: expected }, data });
      if (count === 0) return false;
      await tx.auditLog.create({ data: auditData(audit) });
      return true;
    });
    return written ? this.getGameXpConfig() : null;
  }

  async searchAudit({ action, q, from, before, page }: AuditSearch, pageSize: number) {
    const where = {
      ...(action ? { action: { startsWith: action } } : {}),
      ...(q ? { entityId: { contains: q, mode: "insensitive" as const } } : {}),
      ...(from || before ? { createdAt: { ...(from ? { gte: from } : {}), ...(before ? { lt: before } : {}) } } : {}),
    };
    const [rows, total] = await this.db.$transaction([
      this.db.auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize }),
      this.db.auditLog.count({ where }),
    ]);
    const actorIds = [...new Set(rows.flatMap((r) => (r.actorId ? [r.actorId] : [])))];
    const actors = await this.db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } });
    const names = new Map(actors.map((u) => [u.id, u.name]));
    return { items: rows.map((r) => ({ ...r, detail: toDetail(r.detail), actorName: (r.actorId && names.get(r.actorId)) || null })), total };
  }
  async listAudit(limit: number, before?: Date): Promise<AuditRow[]> {
    const rows = await this.db.auditLog.findMany({
      where: before ? { createdAt: { lt: before } } : {},
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return rows.map((r) => ({ ...r, detail: toDetail(r.detail) }));
  }
}
