import type { AuditSearch } from "./cms-store";
import type { AdminUsersQuery } from "@ielts/shared";
import { randomUUID } from "node:crypto";
import { DEFAULT_XP_CONFIG, type Permission, type XpValues, type GameXpConfig } from "@ielts/shared";
import type { AdminUserRow, AuditInput, AuditRow, CmsStore, GameConfigRow, LessonRow, RoleRow, GameXpConfigRow, VersionPatch, VersionRow, NewVersion, XpConfigRow } from "./cms-store";
import type { MemoryStore } from "../store/memory-store";
import { TRACKS, type LessonPlacement } from "../lessons/placements";
import { MemoryProgramStore } from "../programs/memory-program-store";
import { levelSchema } from "@ielts/shared";

/** In-memory CmsStore for tests. `users` lets listUsers see the accounts of a MemoryStore. */
export class MemoryCmsStore implements CmsStore {
  private readonly lessons = new Map<string, LessonRow>();
  private readonly versions: VersionRow[] = [];
  /** The placements live here; tests give it to the app as its ProgramStore. */
  readonly programs = new MemoryProgramStore();
  private readonly roles = new Map<string, RoleRow>();
  private readonly userRoles = new Map<string, Set<string>>();
  readonly audit: AuditRow[] = [];
  private ownXp: XpConfigRow = { ...DEFAULT_XP_CONFIG, rowVersion: 0, updatedBy: null, updatedAt: new Date() };

  constructor(private readonly users?: MemoryStore) {}

  async listLessons(): Promise<LessonRow[]> {
    return [...this.lessons.values()].map((l) => ({ ...l }));
  }
  async getLesson(id: string): Promise<LessonRow | null> {
    const l = this.lessons.get(id);
    return l ? { ...l } : null;
  }
  async insertLesson(lesson: Omit<LessonRow, "publishedNumber" | "archived">): Promise<void> {
    if (this.lessons.has(lesson.id) || [...this.lessons.values()].some((l) => l.slug === lesson.slug)) {
      throw new Error("lesson id or slug already exists");
    }
    this.lessons.set(lesson.id, { ...lesson, publishedNumber: null, archived: false });
    await this.placeLesson(lesson.id, lesson);
  }
  async placeLesson(id: string, { level, order, tracks }: Pick<LessonRow, "level" | "order" | "tracks">): Promise<void> {
    const unit = { type: "lesson", id } as const;
    const found = await this.programs.listUnits({ unit });
    // A level outside CEFR has no group to go to (only broken legacy data).
    const placed = levelSchema.safeParse(level).success ? TRACKS.filter((track) => tracks.includes(track)) : [];
    const kept = found.filter((u) => !TRACKS.some((track) => track === u.programId));
    const next = await Promise.all(
      placed.map(async (programId) => {
        const same = found.find((u) => u.programId === programId);
        const groups = await this.programs.listGroups(programId);
        const code = programId === "ielts" ? "chung" : level.toLowerCase();
        const keep = same && (programId === "ielts" || same.levelCode === level);
        const groupId = keep ? same.groupId : (groups.find((g) => g.code === code)?.id ?? `${programId}-${code}`);
        return { programId, groupId, levelCode: level, position: order };
      }),
    );
    await this.programs.replacePlacements(unit, [...kept, ...next]);
  }
  async listPlacements(): Promise<LessonPlacement[]> {
    const programs = await this.programs.listPrograms();
    return (await this.programs.listUnits()).flatMap((u) => {
      const track = TRACKS.find((t) => t === u.programId);
      const level = levelSchema.safeParse(u.levelCode);
      const cefr = programs.find((p) => p.id === u.programId)?.levelScaleId === "cefr";
      return u.type === "lesson" && track && cefr && level.success ? [{ lessonId: u.unitId, track, level: level.data, position: u.position }] : [];
    });
  }
  async updateLessonMeta(id: string, meta: Pick<LessonRow, "slug" | "level" | "order" | "tracks">): Promise<void> {
    const l = this.lessons.get(id);
    if (l) this.lessons.set(id, { ...l, ...meta });
  }
  async setArchived(id: string, archived: boolean): Promise<void> {
    const l = this.lessons.get(id);
    if (l) this.lessons.set(id, { ...l, archived });
  }

  async listVersions(lessonId: string): Promise<VersionRow[]> {
    return this.versions.filter((v) => v.lessonId === lessonId).map((v) => ({ ...v })).sort((a, b) => a.number - b.number);
  }
  async getVersion(lessonId: string, number: number): Promise<VersionRow | null> {
    const v = this.versions.find((x) => x.lessonId === lessonId && x.number === number);
    return v ? { ...v } : null;
  }
  async insertVersion(v: NewVersion): Promise<VersionRow> {
    const number = this.versions.filter((x) => x.lessonId === v.lessonId).length + 1;
    const row: VersionRow = { ...v, editorIds: [...(v.editorIds ?? [])], number, rowVersion: 0, updatedAt: new Date(), publishedAt: null };
    this.versions.push(row);
    return { ...row };
  }
  async updateVersion(lessonId: string, number: number, expected: number, patch: VersionPatch, authorId: string | null): Promise<VersionRow | null> {
    const v = this.versions.find((x) => x.lessonId === lessonId && x.number === number);
    if (!v || v.rowVersion !== expected || (v.status !== "draft" && v.status !== "in_review")) return null;
    const { editorId, ...changes } = patch;
    if (editorId !== undefined && !v.editorIds.includes(editorId)) v.editorIds = [...v.editorIds, editorId];
    Object.assign(v, changes, { rowVersion: v.rowVersion + 1, updatedAt: new Date(), authorId: authorId ?? v.authorId });
    return { ...v };
  }
  async publishVersion(lessonId: string, number: number, expected: number, at: Date): Promise<VersionRow | null> {
    const target = this.versions.find((x) => x.lessonId === lessonId && x.number === number);
    if (!target || target.rowVersion !== expected || target.status === "published") return null;
    for (const v of this.versions) {
      if (v.lessonId === lessonId && v.status === "published") v.status = "superseded";
    }
    Object.assign(target, { status: "published", publishedAt: at, rowVersion: target.rowVersion + 1, updatedAt: at });
    const lesson = this.lessons.get(lessonId);
    if (lesson) this.lessons.set(lessonId, { ...lesson, publishedNumber: number });
    return { ...target };
  }
  async listPublished(): Promise<unknown[]> {
    return [...this.lessons.values()]
      .filter((l) => !l.archived && l.publishedNumber !== null)
      .map((l) => this.versions.find((v) => v.lessonId === l.id && v.number === l.publishedNumber)?.content)
      .filter((c) => c !== undefined);
  }

  async publishedRevision(): Promise<string> {
    const placements = await this.listPlacements();
    return [...this.lessons.values()]
      .filter((l) => !l.archived && l.publishedNumber !== null)
      .map((l) => {
        const version = this.versions.find((v) => v.lessonId === l.id && v.number === l.publishedNumber);
        const places = placements.filter((p) => p.lessonId === l.id).map((p) => `${p.track}@${p.level}/${p.position}`);
        return `${l.id}:${l.publishedNumber}:${version?.rowVersion}:${places.join("|")}`;
      })
      .sort()
      .join();
  }

  async listRoles(): Promise<RoleRow[]> {
    return [...this.roles.values()].map((r) => ({ ...r, permissions: [...r.permissions] }));
  }
  async getRole(id: string): Promise<RoleRow | null> {
    const r = this.roles.get(id);
    return r ? { ...r, permissions: [...r.permissions] } : null;
  }
  async findRoleByKey(key: string): Promise<RoleRow | null> {
    const r = [...this.roles.values()].find((x) => x.key === key);
    return r ? { ...r, permissions: [...r.permissions] } : null;
  }
  async createRole(role: { key?: string; name: string; permissions: Permission[] }): Promise<RoleRow> {
    if ([...this.roles.values()].some((r) => r.name === role.name)) throw new Error("role name exists");
    const row: RoleRow = { id: randomUUID(), key: role.key ?? null, name: role.name, permissions: [...role.permissions] };
    this.roles.set(row.id, row);
    return { ...row };
  }
  async updateRole(id: string, role: { name: string; permissions: Permission[] }): Promise<RoleRow | null> {
    const r = this.roles.get(id);
    if (!r) return null;
    const next = { ...r, name: role.name, permissions: [...role.permissions] };
    this.roles.set(id, next);
    return { ...next };
  }
  async listUsers(): Promise<AdminUserRow[]> {
    return [...(this.users?.users.values() ?? [])].map((u) => ({
      id: u.id, email: u.email, name: u.name, roleIds: [...(this.userRoles.get(u.id) ?? [])],
    }));
  }
  async searchUsers({ q, roleId, page }: AdminUsersQuery, pageSize: number) {
    const needle = q.toLowerCase();
    const found = (await this.listUsers()).filter(
      (u) => (u.name?.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle)) && (!roleId || u.roleIds.includes(roleId)),
    );
    return { items: found.slice((page - 1) * pageSize, page * pageSize), total: found.length };
  }
  async setUserRoles(userId: string, roleIds: string[]): Promise<void> {
    this.userRoles.set(userId, new Set(roleIds));
  }
  async addUserRole(userId: string, roleId: string): Promise<void> {
    this.userRoles.set(userId, new Set([...(this.userRoles.get(userId) ?? []), roleId]));
  }
  async permissionsOf(userId: string): Promise<Permission[]> {
    const granted = new Set<Permission>();
    for (const roleId of this.userRoles.get(userId) ?? []) {
      for (const p of this.roles.get(roleId)?.permissions ?? []) granted.add(p);
    }
    return [...granted];
  }
  async roleKeysOf(userId: string): Promise<string[]> {
    return [...(this.userRoles.get(userId) ?? [])].flatMap((id) => this.roles.get(id)?.key ?? []);
  }
  async countUsersWithRole(roleId: string): Promise<number> {
    return [...this.userRoles.values()].filter((s) => s.has(roleId)).length;
  }

  async appendAudit(entry: AuditInput): Promise<void> {
    this.audit.unshift({ id: randomUUID(), createdAt: new Date(), ...entry, detail: entry.detail ?? null });
  }

  private readonly gameConfigs = new Map<string, GameConfigRow>();

  async getGameConfig(game: string): Promise<GameConfigRow | null> {
    const row = this.gameConfigs.get(game);
    return row ? { ...row } : null;
  }
  async saveGameConfig(game: string, style: string, actorId: string, audit: AuditInput): Promise<GameConfigRow> {
    const row = { game, style, updatedBy: actorId, updatedAt: new Date() };
    this.gameConfigs.set(game, row);
    await this.appendAudit(audit);
    return { ...row };
  }

  /** Shares the row with the MemoryStore it was built with, so the learner side sees admin changes. */
  async getXpConfig(): Promise<XpConfigRow> {
    return { ...(this.users?.xpConfig ?? this.ownXp) };
  }
  async updateXpConfig(expected: number, values: XpValues, actorId: string, audit: AuditInput): Promise<XpConfigRow | null> {
    const current = this.users?.xpConfig ?? this.ownXp;
    if (current.rowVersion !== expected) return null;
    const next: XpConfigRow = { ...values, rowVersion: current.rowVersion + 1, updatedBy: actorId, updatedAt: new Date() };
    if (this.users) this.users.xpConfig = next;
    else this.ownXp = next;
    await this.appendAudit(audit);
    return { ...next };
  }
  private gameXp: GameXpConfigRow | null = null;
  async getGameXpConfig(): Promise<GameXpConfigRow | null> {
    return this.gameXp && structuredClone(this.gameXp);
  }
  async updateGameXpConfig(expected: number, config: GameXpConfig, actorId: string, audit: AuditInput): Promise<GameXpConfigRow | null> {
    if ((this.gameXp?.rowVersion ?? 0) !== expected) return null;
    this.gameXp = { config: structuredClone(config), rowVersion: expected + 1, updatedBy: actorId, updatedAt: new Date() };
    await this.appendAudit(audit);
    return structuredClone(this.gameXp);
  }
  async searchAudit({ action, q, from, before, page }: AuditSearch, pageSize: number) {
    const needle = q.toLowerCase();
    const found = this.audit
      .filter((a) => a.action.startsWith(action) && a.entityId.toLowerCase().includes(needle) && (!from || a.createdAt >= from) && (!before || a.createdAt < before))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const items = found
      .slice((page - 1) * pageSize, page * pageSize)
      .map((a) => ({ ...a, actorName: (a.actorId && this.users?.users.get(a.actorId)?.name) || null }));
    return { items, total: found.length };
  }
  async listAudit(limit: number, before?: Date): Promise<AuditRow[]> {
    return this.audit.filter((a) => !before || a.createdAt < before).slice(0, limit);
  }
}
