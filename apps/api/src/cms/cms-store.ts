import type { Permission, VersionStatus } from "@ielts/shared";

export type LessonRow = {
  id: string;
  slug: string;
  level: string;
  order: number;
  tracks: string[];
  publishedNumber: number | null;
  archived: boolean;
};

export type VersionRow = {
  lessonId: string;
  number: number;
  status: VersionStatus;
  content: unknown;
  rowVersion: number;
  authorId: string | null;
  updatedAt: Date;
  publishedAt: Date | null;
};

export type RoleRow = { id: string; key: string | null; name: string; permissions: Permission[] };
export type AdminUserRow = { id: string; email: string; name: string; roleIds: string[] };
export type AuditRow = { id: string; actorId: string | null; action: string; entity: string; entityId: string; createdAt: Date };

export type VersionPatch = Partial<Pick<VersionRow, "status" | "content" | "publishedAt">>;

/** Persistence for lessons, versions, roles and the audit log; business rules live in CmsService. */
export type CmsStore = {
  listLessons(): Promise<LessonRow[]>;
  getLesson(id: string): Promise<LessonRow | null>;
  /** Fails if id or slug already exist. */
  insertLesson(lesson: Omit<LessonRow, "publishedNumber" | "archived">): Promise<void>;
  updateLessonMeta(id: string, meta: Pick<LessonRow, "slug" | "level" | "order" | "tracks">): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;

  listVersions(lessonId: string): Promise<VersionRow[]>;
  getVersion(lessonId: string, number: number): Promise<VersionRow | null>;
  /** The version gets the next number of its lesson and rowVersion 0. */
  insertVersion(v: Pick<VersionRow, "lessonId" | "status" | "content" | "authorId">): Promise<VersionRow>;
  /** Applies the patch only if rowVersion still equals `expected`; returns null otherwise. Bumps rowVersion. */
  updateVersion(lessonId: string, number: number, expected: number, patch: VersionPatch, authorId: string | null): Promise<VersionRow | null>;
  /** One transaction: the current published version becomes superseded, this one published. */
  publishVersion(lessonId: string, number: number, at: Date): Promise<VersionRow>;
  /** Content of every published, non-archived lesson, for the public catalog. */
  listPublished(): Promise<unknown[]>;

  listRoles(): Promise<RoleRow[]>;
  getRole(id: string): Promise<RoleRow | null>;
  findRoleByKey(key: string): Promise<RoleRow | null>;
  createRole(role: { key?: string; name: string; permissions: Permission[] }): Promise<RoleRow>;
  updateRole(id: string, role: { name: string; permissions: Permission[] }): Promise<RoleRow | null>;
  listUsers(): Promise<AdminUserRow[]>;
  setUserRoles(userId: string, roleIds: string[]): Promise<void>;
  addUserRole(userId: string, roleId: string): Promise<void>;
  permissionsOf(userId: string): Promise<Permission[]>;
  countUsersWithRole(roleId: string): Promise<number>;

  appendAudit(entry: { actorId: string | null; action: string; entity: string; entityId: string }): Promise<void>;
  /** Newest first; `before` is an exclusive createdAt bound. */
  listAudit(limit: number, before?: Date): Promise<AuditRow[]>;
};

export const CMS_STORE = Symbol("CMS_STORE");
