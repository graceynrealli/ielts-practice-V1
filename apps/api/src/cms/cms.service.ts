import { ADMIN_PAGE_SIZE, type AdminPage, type AdminUsersQuery, type AdminAuditQuery } from "@ielts/shared";
import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException, OnModuleInit } from "@nestjs/common";
import {
  ADMIN_ROLE_KEY,
  ALL_PERMISSIONS,
  DEFAULT_ROLES,
  lessonContentIssues,
  lessonDiff,
  lessonSchema,
  lessonTrackSchema,
  type PlacementInput,
  publishIssues,
  unknownFields,
  type ContentIssue,
  type ExportResult,
  type ExportSource,
  type ImportPreview,
  type ImportStatus,
  type Lesson,
  type Permission,
  type RoleInput,
} from "@ielts/shared";
import { APP_CONFIG, type AppConfig } from "../config";
import { fillDifficulty } from "../lessons/content-tools";
import { LessonsService } from "../lessons/lessons.service";
import { placedLesson, placesByLesson } from "../lessons/placements";
import { levelAt, nextPosition, resolvePlacement, type Spot } from "../programs/placement";
import { PROGRAM_STORE, type ProgramStore } from "../programs/program-store";
import { CMS_STORE, type AdminUserRow, type CmsStore, type NamedAuditRow, type LessonRow, type RoleRow, type VersionRow } from "./cms-store";

export type VersionDto = {
  lessonId: string;
  number: number;
  status: VersionRow["status"];
  rowVersion: number;
  content: unknown;
  authorId: string | null;
  updatedAt: string;
};

export type LessonSummary = {
  id: string;
  slug: string;
  title: string;
  level: string;
  order: number;
  publishedNumber: number | null;
  latestNumber: number;
  latestStatus: VersionRow["status"];
  archived: boolean;
};

const toDto = (v: VersionRow): VersionDto => ({
  lessonId: v.lessonId, number: v.number, status: v.status, rowVersion: v.rowVersion,
  content: v.content, authorId: v.authorId, updatedAt: v.updatedAt.toISOString(),
});

const invalid = (errors: ContentIssue[]): BadRequestException => new BadRequestException({ errors });

const OPEN: VersionRow["status"][] = ["draft", "in_review"];

/** Why an import is refused, for the lessons preview marks as skipped. */
const IMPORT_REFUSED: Partial<Record<ImportStatus, string>> = {
  archived: "Bài này đã lưu trữ",
  open_draft: "Bài này đang có bản nháp, xử lý bản đó trước",
  identical: "Nội dung giống hệt bản mới nhất",
};

/** The id rule of `lessonSchema`: anything else (a NUL byte breaks Postgres) is not worth a lookup. */
const LESSON_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** `lesson` is what a draft would store; null when the content is invalid. */
type Classified = { preview: ImportPreview; lesson: Lesson | null; isNewRow: boolean };

/** Stored content in the form an imported file is compared in: difficulty filled, unknown keys dropped. */
const comparable = (content: unknown): unknown => {
  const filled = fillDifficulty(content).content;
  const parsed = lessonSchema.safeParse(filled);
  return parsed.success ? parsed.data : filled;
};

const SELF_REVIEW = "Bạn đã viết bản này, cần người khác duyệt";
const BEYOND_OWN_PERMISSIONS = "Bạn không thể cấp hoặc sửa quyền mà mình không có";
const ADMIN_ROLE_BY_ADMIN_ONLY = "Chỉ Quản trị mới được giao vai trò Quản trị";

const DAY_MS = 24 * 60 * 60 * 1000;
/** The audit filter takes calendar days as the admin reads them: Vietnam time, which has no daylight saving. */
const vietnamDayStart = (day: string): Date => new Date(`${day}T00:00:00+07:00`);

@Injectable()
export class CmsService implements OnModuleInit {
  constructor(
    @Inject(CMS_STORE) private readonly store: CmsStore,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly lessons: LessonsService,
    @Inject(PROGRAM_STORE) private readonly programs: ProgramStore,
  ) {}

  /**
   * Creates the default roles on first start; an existing role keeps whatever permissions it has,
   * except the built-in admin role, which is reset to ALL_PERMISSIONS on every start (new permissions reach it).
   */
  async onModuleInit(): Promise<void> {
    for (const role of DEFAULT_ROLES) {
      const existing = await this.store.findRoleByKey(role.key);
      if (!existing) {
        await this.store.createRole({ key: role.key, name: role.name, permissions: [...role.permissions] });
      } else if (role.key === ADMIN_ROLE_KEY) {
        const complete = ALL_PERMISSIONS.every((p) => existing.permissions.includes(p)) && existing.permissions.length === ALL_PERMISSIONS.length;
        if (!complete) await this.store.updateRole(existing.id, { name: existing.name, permissions: [...ALL_PERMISSIONS] });
      }
    }
  }

  async permissionsOf(userId: string): Promise<Permission[]> {
    return this.store.permissionsOf(userId);
  }

  /** Called on login: an email listed in ADMIN_EMAILS becomes an admin. */
  async grantAdminIfListed(userId: string, email: string): Promise<void> {
    if (!this.config.adminEmails.includes(email.trim().toLowerCase())) return;
    await this.grantAdminRole(userId);
  }

  async grantAdminRole(userId: string): Promise<void> {
    const admin = await this.store.findRoleByKey(ADMIN_ROLE_KEY);
    if (admin) await this.store.addUserRole(userId, admin.id);
  }

  // ---- lessons ----

  async listLessons(): Promise<LessonSummary[]> {
    const rows = await this.store.listLessons();
    const summaries = await Promise.all(
      rows.map(async (row): Promise<LessonSummary | null> => {
        const versions = await this.store.listVersions(row.id);
        const latest = versions[versions.length - 1];
        if (!latest) return null;
        const title = (latest.content as { title?: unknown }).title;
        return {
          id: row.id, slug: row.slug, title: typeof title === "string" ? title : row.id, level: row.level, order: row.order,
          publishedNumber: row.publishedNumber, latestNumber: latest.number, latestStatus: latest.status, archived: row.archived,
        };
      }),
    );
    return summaries.flatMap((s) => (s ? [s] : [])).sort((a, b) => a.level.localeCompare(b.level) || a.order - b.order);
  }

  async listVersions(lessonId: string): Promise<VersionDto[]> {
    await this.requireLesson(lessonId);
    return (await this.store.listVersions(lessonId)).map(toDto);
  }

  async getVersion(lessonId: string, number: number): Promise<VersionDto> {
    return toDto(await this.requireVersion(lessonId, number));
  }

  /** Lesson contents for download; a draft that no longer passes the schema is still returned as it is. */
  async exportLessons(ids: string[], source: ExportSource, actorId: string): Promise<ExportResult> {
    const result: ExportResult = { lessons: [], skipped: [] };
    // Where a lesson sits lives in the placements, not in the content it was created with (R4).
    const places = placesByLesson(await this.store.listPlacements());
    for (const id of ids) {
      const lesson = await this.store.getLesson(id);
      const version = lesson && (await this.versionToExport(lesson, source));
      if (!version) {
        const reason = lesson && source === "published" ? "never_published" : "not_found";
        result.skipped.push({ id, reason });
        continue;
      }
      const parsed = lessonSchema.safeParse(fillDifficulty(version.content).content);
      const content = parsed.success ? placedLesson(parsed.data, places.get(id)) : null;
      result.lessons.push(content ?? fillDifficulty(version.content).content);
      await this.audit(actorId, "lesson.export", "lesson", id);
    }
    return result;
  }

  private async versionToExport(lesson: LessonRow, source: ExportSource): Promise<VersionRow | null> {
    if (source === "latest") return (await this.store.listVersions(lesson.id)).at(-1) ?? null;
    return lesson.publishedNumber === null ? null : this.store.getVersion(lesson.id, lesson.publishedNumber);
  }

  /** What importing this lesson would do (R3); writes nothing. */
  async previewImport(content: unknown, placement?: PlacementInput): Promise<ImportPreview> {
    const spot = await this.spotOf(placement);
    return (await this.classify(await this.filled(content, spot, placement))).preview;
  }

  /** Creates a draft from one lesson of a file; `expectedLatest` is what the preview reported (R6). */
  async importLesson(content: unknown, expectedLatest: number | null, actorId: string, placement?: PlacementInput): Promise<VersionDto> {
    const spot = await this.spotOf(placement);
    const { preview, lesson, isNewRow } = await this.classify(await this.filled(content, spot, placement));
    if (!lesson) throw invalid(preview.errors);
    const refused = IMPORT_REFUSED[preview.status];
    if (refused) throw new ConflictException(refused);
    if (preview.latestNumber !== expectedLatest) throw new ConflictException("Bài đã đổi sau khi xem trước, hãy kiểm tra lại file");
    if (isNewRow) await this.insertLessonRow(lesson);
    // Only a lesson that is new is placed: an existing one keeps its places.
    if (spot && preview.latestNumber === null) await this.place(lesson, spot);
    // One write carries the new content, so an interrupted import cannot leave a draft that copies the old one.
    const version = await this.store.insertVersion({ lessonId: lesson.id, status: "draft", content: lesson, authorId: actorId, editorIds: [actorId] });
    await this.audit(actorId, "lesson.import", "lesson", lesson.id);
    return toDto(version);
  }

  private async classify(content: unknown): Promise<Classified> {
    const id = (content as { id?: unknown } | null | undefined)?.id;
    const lessonId = typeof id === "string" ? id : null;
    const row = lessonId !== null && LESSON_ID.test(lessonId) ? await this.store.getLesson(lessonId) : null;
    const versions = row ? await this.store.listVersions(row.id) : [];
    const latest = versions.at(-1) ?? null;
    const filled = fillDifficulty(content).content;
    const { lesson, errors } = await this.check(filled, row?.id);
    const preview: ImportPreview = { status: "invalid", lessonId, latestNumber: latest?.number ?? null, errors, warnings: [], changes: [] };
    if (!lesson || errors.length > 0) return { preview, lesson: null, isNewRow: !row };

    preview.warnings = unknownFields(filled, lesson);
    const changes = latest ? lessonDiff(comparable(latest.content), lesson) : [];
    if (row?.archived) preview.status = "archived";
    else if (versions.some((v) => OPEN.includes(v.status))) preview.status = "open_draft";
    else if (!latest) preview.status = "new";
    else if (changes.length === 0) preview.status = "identical";
    else Object.assign(preview, { status: "changed", changes });
    // A row without any version (an interrupted create) counts as new and is reused.
    return { preview, lesson, isNewRow: !row };
  }

  private async spotOf(placement: PlacementInput | undefined): Promise<Spot | null> {
    return placement ? resolvePlacement(this.programs, { ...placement, levelCode: placement.levelCode ?? null }) : null;
  }

  /**
   * With a placement, a file may leave out level, order and tracks: an existing lesson keeps its own, a new one
   * takes the chosen level, the next free number of that level and the tab of the chosen program.
   */
  private async filled(content: unknown, spot: Spot | null, placement: PlacementInput | undefined): Promise<unknown> {
    if (!spot || !placement || typeof content !== "object" || content === null || Array.isArray(content)) return content;
    const given = content as Record<string, unknown>;
    const rows = await this.store.listLessons();
    const own = rows.find((r) => r.id === given["id"]);
    const level = given["level"] ?? own?.level ?? spot.levelCode ?? undefined;
    const order = given["order"] ?? own?.order ?? Math.max(0, ...rows.filter((r) => r.level === level).map((r) => r.order)) + 1;
    const track = lessonTrackSchema.safeParse(placement.programId);
    const tracks = given["tracks"] ?? (own?.tracks.length ? own.tracks : track.success ? [track.data] : undefined);
    return { ...given, ...(level === undefined ? {} : { level }), order, ...(tracks === undefined ? {} : { tracks }) };
  }

  /** The chosen group becomes the lesson's only place. */
  private async place(lesson: Lesson, spot: Spot): Promise<void> {
    const { programId, id: groupId } = spot.group;
    const position = await nextPosition(this.programs, spot.group);
    await this.programs.replacePlacements({ type: "lesson", id: lesson.id }, [{ programId, groupId, levelCode: levelAt(spot, lesson.level), position }]);
  }

  private async insertLessonRow(lesson: Lesson): Promise<void> {
    try {
      await this.store.insertLesson({ id: lesson.id, slug: lesson.slug, level: lesson.level, order: lesson.order, tracks: lesson.tracks });
    } catch {
      throw new ConflictException("Mã bài hoặc slug đã có");
    }
  }

  async createLesson(content: unknown, actorId: string, placement?: PlacementInput): Promise<VersionDto> {
    const spot = await this.spotOf(placement);
    const lesson = await this.validate(await this.filled(content, spot, placement));
    await this.insertLessonRow(lesson);
    if (spot) await this.place(lesson, spot);
    const version = await this.store.insertVersion({ lessonId: lesson.id, status: "draft", content: lesson, authorId: actorId, editorIds: [actorId] });
    await this.audit(actorId, "lesson.create", "lesson", lesson.id);
    return toDto(version);
  }

  /** Starts a new draft from the latest version, or returns 409 with the draft that is already open. */
  async createDraft(lessonId: string, actorId: string): Promise<VersionDto> {
    await this.requireLesson(lessonId);
    const versions = await this.store.listVersions(lessonId);
    const open = versions.find((v) => OPEN.includes(v.status));
    if (open) throw new ConflictException(toDto(open));
    const latest = versions[versions.length - 1];
    if (!latest) throw new NotFoundException();
    const draft = await this.store.insertVersion({ lessonId, status: "draft", content: latest.content, authorId: actorId });
    await this.audit(actorId, "lesson.draft", "lesson", lessonId);
    return toDto(draft);
  }

  async saveDraft(lessonId: string, number: number, content: unknown, rowVersion: number | undefined, actorId: string): Promise<VersionDto> {
    const current = await this.requireVersion(lessonId, number);
    if (!OPEN.includes(current.status)) throw new ConflictException("Bản này đã xuất bản, hãy tạo bản nháp mới");
    if (rowVersion === undefined) throw new BadRequestException("Thiếu rowVersion");
    const lesson = await this.validate(content, lessonId);
    const saved = await this.store.updateVersion(lessonId, number, rowVersion, { content: lesson, status: "draft", editorId: actorId }, actorId);
    if (!saved) throw new ConflictException(toDto(await this.requireVersion(lessonId, number)));
    // The lesson row (slug, level, order) follows the published version only, so a draft cannot free a live slug.
    await this.audit(actorId, "lesson.save", "lesson", lessonId);
    return toDto(saved);
  }

  async submit(lessonId: string, number: number, rowVersion: number, actorId: string): Promise<VersionDto> {
    const current = await this.requireUnchanged(lessonId, number, rowVersion);
    if (current.status !== "draft") throw new ConflictException("Chỉ bản nháp mới gửi duyệt được");
    await this.validate(current.content, lessonId);
    const saved = await this.store.updateVersion(lessonId, number, rowVersion, { status: "in_review" }, actorId);
    if (!saved) throw new ConflictException(toDto(await this.requireVersion(lessonId, number)));
    await this.audit(actorId, "lesson.submit", "lesson", lessonId);
    return toDto(saved);
  }

  /** Publishes an in-review version; publishing an old (superseded) one rolls back by copying it into a new version. */
  async publish(lessonId: string, number: number, rowVersion: number, actorId: string): Promise<VersionDto> {
    const current = await this.requireUnchanged(lessonId, number, rowVersion);
    if (current.status === "published") throw new ConflictException("Bản này đang được xuất bản");
    // A superseded version was live before, so rolling back to it needs no second review.
    if (current.status === "draft") throw new ConflictException("Cần gửi duyệt trước khi xuất bản");
    // R4; a rollback is exempt (R5). The list belongs to the rowVersion just checked, which the write checks again.
    if (current.status === "in_review" && current.editorIds.includes(actorId) && !(await this.isAdmin(actorId))) {
      throw new ForbiddenException(SELF_REVIEW);
    }
    // Rolling back to a version saved before FEAT-014: it gets `difficulty` by rule D1, like the catalog does.
    const content = current.status === "superseded" ? fillDifficulty(current.content).content : current.content;
    // Checked on the raw content so the author sees one clear message instead of a schema error on every exercise.
    const noLevel = publishIssues(typeof content === "object" && content !== null ? (content as Parameters<typeof publishIssues>[0]) : {});
    if (noLevel.length > 0) throw invalid(noLevel);
    const lesson = await this.validate(content, lessonId);
    const target =
      current.status === "superseded"
        ? await this.store.insertVersion({ lessonId, status: "draft", content: lesson, authorId: actorId })
        : current;
    const published = await this.store.publishVersion(lessonId, target.number, target.rowVersion, new Date());
    if (!published) throw new ConflictException(toDto(await this.requireVersion(lessonId, target.number)));
    // The row keeps what the content says (the previous release reads it); placements move only in /admin (R3, R4).
    await this.store.updateLessonMeta(lessonId, { slug: lesson.slug, level: lesson.level, order: lesson.order, tracks: lesson.tracks });
    await this.lessons.refresh();
    await this.audit(actorId, current.status === "superseded" ? "lesson.rollback" : "lesson.publish", "lesson", lessonId);
    return toDto(published);
  }

  async archive(lessonId: string, actorId: string): Promise<void> {
    await this.requireLesson(lessonId);
    await this.store.setArchived(lessonId, true);
    await this.lessons.refresh();
    await this.audit(actorId, "lesson.archive", "lesson", lessonId);
  }

  // ---- users and roles ----

  listUsers(): Promise<AdminUserRow[]> {
    return this.store.listUsers();
  }

  async searchUsers(query: AdminUsersQuery): Promise<AdminPage<AdminUserRow>> {
    const found = await this.store.searchUsers(query, ADMIN_PAGE_SIZE);
    return { ...found, page: query.page, pageSize: ADMIN_PAGE_SIZE };
  }

  listRoles(): Promise<RoleRow[]> {
    return this.store.listRoles();
  }

  async createRole(input: RoleInput, actorId: string): Promise<RoleRow> {
    if (!(await this.isAdmin(actorId))) await this.requireHeld(actorId, input.permissions);
    try {
      const role = await this.store.createRole({ name: input.name, permissions: input.permissions });
      await this.audit(actorId, "role.create", "role", role.id);
      return role;
    } catch {
      throw new ConflictException("Tên vai trò đã có");
    }
  }

  async updateRole(roleId: string, input: RoleInput, actorId: string): Promise<RoleRow> {
    const existing = await this.store.getRole(roleId);
    if (!existing) throw new NotFoundException();
    // Both what the role has now and what it would have must be within the actor's own permissions.
    if (!(await this.isAdmin(actorId))) {
      if (existing.key === ADMIN_ROLE_KEY) throw new ForbiddenException(BEYOND_OWN_PERMISSIONS);
      await this.requireHeld(actorId, [...existing.permissions, ...input.permissions]);
    }
    // The admin role always keeps every permission, so nobody can lock themselves out.
    const permissions = existing.key === ADMIN_ROLE_KEY ? [...ALL_PERMISSIONS] : input.permissions;
    const name = existing.key === ADMIN_ROLE_KEY ? existing.name : input.name;
    let updated: RoleRow | null;
    try {
      updated = await this.store.updateRole(roleId, { name, permissions });
    } catch {
      throw new ConflictException("Tên vai trò đã có");
    }
    if (!updated) throw new NotFoundException();
    await this.audit(actorId, "role.update", "role", roleId);
    return updated;
  }

  async setUserRoles(userId: string, roleIds: string[], actorId: string): Promise<void> {
    const roles = await this.store.listRoles();
    const known = new Set(roles.map((r) => r.id));
    if (roleIds.some((id) => !known.has(id))) throw new BadRequestException("Vai trò không tồn tại");
    const users = await this.store.listUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) throw new NotFoundException();
    const admin = roles.find((r) => r.key === ADMIN_ROLE_KEY);
    // Only roles being added or removed are checked: the ones the user keeps are sent back unchanged.
    if (!(await this.isAdmin(actorId))) {
      const changed = roles.filter((r) => roleIds.includes(r.id) !== user.roleIds.includes(r.id));
      if (changed.some((r) => r.key === ADMIN_ROLE_KEY)) throw new ForbiddenException(ADMIN_ROLE_BY_ADMIN_ONLY);
      await this.requireHeld(actorId, changed.flatMap((r) => r.permissions));
    }
    if (admin && user.roleIds.includes(admin.id) && !roleIds.includes(admin.id) && (await this.store.countUsersWithRole(admin.id)) <= 1) {
      throw new ConflictException("Phải còn ít nhất một Quản trị");
    }
    await this.store.setUserRoles(userId, roleIds);
    // A concurrent request may have removed the other admin meanwhile: put the roles back rather than leave none.
    if (admin && (await this.store.countUsersWithRole(admin.id)) === 0) {
      await this.store.setUserRoles(userId, user.roleIds);
      throw new ConflictException("Phải còn ít nhất một Quản trị");
    }
    await this.audit(actorId, "user.roles", "user", userId);
  }

  async searchAudit({ from, to, ...filters }: AdminAuditQuery): Promise<AdminPage<NamedAuditRow>> {
    const search = { ...filters, ...(from ? { from: vietnamDayStart(from) } : {}), ...(to ? { before: new Date(vietnamDayStart(to).getTime() + DAY_MS) } : {}) };
    const found = await this.store.searchAudit(search, ADMIN_PAGE_SIZE);
    return { ...found, page: filters.page, pageSize: ADMIN_PAGE_SIZE };
  }

  // ---- helpers ----

  private async isAdmin(userId: string): Promise<boolean> {
    return (await this.store.roleKeysOf(userId)).includes(ADMIN_ROLE_KEY);
  }

  /** 403 unless the actor holds every one of these permissions. */
  private async requireHeld(actorId: string, permissions: Permission[]): Promise<void> {
    const held = await this.store.permissionsOf(actorId);
    if (permissions.some((p) => !held.includes(p))) throw new ForbiddenException(BEYOND_OWN_PERMISSIONS);
  }

  /** The version as the caller last saw it, or 409 with the newer one. */
  private async requireUnchanged(lessonId: string, number: number, rowVersion: number) {
    const current = await this.requireVersion(lessonId, number);
    if (current.rowVersion !== rowVersion) throw new ConflictException(toDto(current));
    return current;
  }

  private async audit(actorId: string, action: string, entity: string, entityId: string): Promise<void> {
    await this.store.appendAudit({ actorId, action, entity, entityId });
  }

  private async requireLesson(id: string): Promise<LessonRow> {
    const lesson = await this.store.getLesson(id);
    if (!lesson) throw new NotFoundException();
    return lesson;
  }

  private async requireVersion(lessonId: string, number: number): Promise<VersionRow> {
    const version = await this.store.getVersion(lessonId, number);
    if (!version) throw new NotFoundException();
    return version;
  }

  /** Schema + content rules + uniqueness against the other lessons; throws 400 with every problem found. */
  private async validate(content: unknown, lessonId?: string): Promise<Lesson> {
    const { lesson, errors } = await this.check(content, lessonId);
    if (!lesson || errors.length > 0) throw invalid(errors);
    return lesson;
  }

  private async check(content: unknown, lessonId?: string): Promise<{ lesson: Lesson | null; errors: ContentIssue[] }> {
    const parsed = lessonSchema.safeParse(content);
    if (!parsed.success) {
      return { lesson: null, errors: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) };
    }
    const lesson = parsed.data;
    const issues = lessonContentIssues(lesson);
    if (lessonId !== undefined && lesson.id !== lessonId) issues.push({ path: "id", message: "Không đổi mã bài sau khi tạo" });
    const others = (await this.store.listLessons()).filter((l) => l.id !== (lessonId ?? ""));
    if (lessonId === undefined && others.some((o) => o.id === lesson.id)) issues.push({ path: "id", message: `Mã bài "${lesson.id}" đã có` });
    if (others.some((o) => o.slug === lesson.slug)) issues.push({ path: "slug", message: `Slug "${lesson.slug}" đã có` });
    if (others.some((o) => o.level === lesson.level && o.order === lesson.order)) {
      issues.push({ path: "order", message: `Thứ tự ${lesson.order} ở trình độ ${lesson.level} đã có` });
    }
    return { lesson, errors: issues };
  }
}
