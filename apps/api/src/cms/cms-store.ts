import type { AdminUsersQuery } from "@ielts/shared";
import type { LessonPlacement } from "../lessons/placements";
import type { Permission, VersionStatus, XpValues, GameXpConfig } from "@ielts/shared";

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
  /** Everyone who wrote this version's content (FEAT-023 R4). */
  editorIds: string[];
  updatedAt: Date;
  publishedAt: Date | null;
};

export type RoleRow = { id: string; key: string | null; name: string; permissions: Permission[] };
export type AdminUserRow = { id: string; email: string; name: string; roleIds: string[] };
export type AuditInput = {
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string;
  /** Extra facts, e.g. `{ old, new }` of an XP change; null/absent for plain events. */
  detail?: Record<string, unknown> | null;
};
export type AuditRow = { id: string; actorId: string | null; action: string; entity: string; entityId: string; detail: Record<string, unknown> | null; createdAt: Date };

/** The single XP table row. */
export type XpConfigRow = XpValues & { rowVersion: number; updatedBy: string | null; updatedAt: Date };

export type GameXpConfigRow = { config: unknown; rowVersion: number; updatedBy: string | null; updatedAt: Date };

/** `editorId` is added to `editorIds` (once) in the same write as the rest of the patch. */
export type VersionPatch = Partial<Pick<VersionRow, "status" | "content" | "publishedAt">> & { editorId?: string };

export type NewVersion = Pick<VersionRow, "lessonId" | "status" | "content" | "authorId"> & { editorIds?: string[] };

export type NamedAuditRow = AuditRow & { actorName: string | null };
/** `action` is a prefix and `q` a part of the object id, both "" for any; `from` is included, `before` is not. */
export type AuditSearch = { action: string; q: string; from?: Date; before?: Date; page: number };

/** Persistence for lessons, versions, roles and the audit log; business rules live in CmsService. */
export type GameConfigRow = { game: string; style: string; updatedBy: string | null; updatedAt: Date };

export type CmsStore = {
  /** Null until an admin saves a setting for the game. */
  getGameConfig(game: string): Promise<GameConfigRow | null>;
  saveGameConfig(game: string, style: string, actorId: string, audit: AuditInput): Promise<GameConfigRow>;
  listLessons(): Promise<LessonRow[]>;
  getLesson(id: string): Promise<LessonRow | null>;
  /** Fails if id or slug already exist. Also places the lesson as its level, order and tracks say. */
  insertLesson(lesson: Omit<LessonRow, "publishedNumber" | "archived">): Promise<void>;
  updateLessonMeta(id: string, meta: Pick<LessonRow, "slug" | "level" | "order" | "tracks">): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
  /**
   * Puts the lesson in the programs of `tracks` at this level and position, and takes it out of the other tab programs.
   * A group chosen for it is kept while its level stays the same. Placements in other programs are not touched.
   */
  placeLesson(id: string, at: Pick<LessonRow, "level" | "order" | "tracks">): Promise<void>;
  /** Every lesson placement in the three tab programs that has a CEFR level. */
  listPlacements(): Promise<LessonPlacement[]>;

  listVersions(lessonId: string): Promise<VersionRow[]>;
  getVersion(lessonId: string, number: number): Promise<VersionRow | null>;
  /** The version gets the next number of its lesson and rowVersion 0. */
  insertVersion(v: NewVersion): Promise<VersionRow>;
  /** Applies the patch only to a draft or in-review version whose rowVersion still equals `expected`; returns null otherwise. Bumps rowVersion. */
  updateVersion(lessonId: string, number: number, expected: number, patch: VersionPatch, authorId: string | null): Promise<VersionRow | null>;
  /**
   * One transaction: the current published version becomes superseded, this one published.
   * Returns null, changing nothing, if rowVersion is no longer `expected` or the version is already published.
   */
  publishVersion(lessonId: string, number: number, expected: number, at: Date): Promise<VersionRow | null>;
  /** Content of every published, non-archived lesson, for the public catalog. */
  listPublished(): Promise<unknown[]>;
  /** A short fingerprint of what listPublished would return: it changes whenever that does, and reads no content. */
  publishedRevision(): Promise<string>;

  listRoles(): Promise<RoleRow[]>;
  getRole(id: string): Promise<RoleRow | null>;
  findRoleByKey(key: string): Promise<RoleRow | null>;
  createRole(role: { key?: string; name: string; permissions: Permission[] }): Promise<RoleRow>;
  updateRole(id: string, role: { name: string; permissions: Permission[] }): Promise<RoleRow | null>;
  listUsers(): Promise<AdminUserRow[]>;
  /** One page of accounts, oldest first; `q` matches name or email ignoring case. */
  searchUsers(query: AdminUsersQuery, pageSize: number): Promise<{ items: AdminUserRow[]; total: number }>;
  setUserRoles(userId: string, roleIds: string[]): Promise<void>;
  addUserRole(userId: string, roleId: string): Promise<void>;
  permissionsOf(userId: string): Promise<Permission[]>;
  /** Keys of the built-in roles the user holds; custom roles have none. */
  roleKeysOf(userId: string): Promise<string[]>;
  countUsersWithRole(roleId: string): Promise<number>;

  appendAudit(entry: AuditInput): Promise<void>;
  getXpConfig(): Promise<XpConfigRow>;
  /** Null until an admin first saves. */
  getGameXpConfig(): Promise<GameXpConfigRow | null>;
  /** Saves only while rowVersion is still `expected` (0: no row yet), with the audit line; null otherwise. */
  updateGameXpConfig(expected: number, config: GameXpConfig, actorId: string, audit: AuditInput): Promise<GameXpConfigRow | null>;
  /**
   * Compare-and-set: applies `values` and bumps `rowVersion` only if it still equals `expected`, and writes the
   * audit entry in the same transaction (both or neither). Returns the new row, or null when the version differs.
   */
  updateXpConfig(expected: number, values: XpValues, actorId: string, audit: AuditInput): Promise<XpConfigRow | null>;
  /** Newest first; `before` is an exclusive createdAt bound. */
  listAudit(limit: number, before?: Date): Promise<AuditRow[]>;
  /** One page, newest first, with the name of who did it. */
  searchAudit(search: AuditSearch, pageSize: number): Promise<{ items: NamedAuditRow[]; total: number }>;
};

export const CMS_STORE = Symbol("CMS_STORE");
