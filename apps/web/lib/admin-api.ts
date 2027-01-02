"use client";

import { ApiError, type GroupInput, type LevelScale, type LevelScaleInput, type PlacementInput, type Program, type ProgramCreate, type ProgramDetail, type ProgramUpdate, type Unit, type UnitPlacement, type UnitRef, type UnitType, type AdminPage, type AdminCourseDeck, type AdminCourseLesson, type AdminCourseLessonRow, type CourseImportResult, type CoursePlacement, type TopicList, type TopicsInput, type VocabImportResult, exportResultSchema, importPreviewSchema, xpConfigAdminSchema, gameXpConfigAdminSchema, type GameXpConfig, type GameXpConfigAdmin, type AdminVocabPage, type AdminVocabWord, type VocabEdit, type VocabNewWord, type ExportSource, type VocabBulkAction, type VocabBulkResult, type MemoryGameConfigAdmin, type MemoryStyle, type Permission, type VersionStatus, type XpConfigAdmin, type XpConfigUpdate, type Overview, type OverviewQuery } from "@ielts/shared";
import { sharedCall } from "./shared-call";

/** Browser side of the admin calls; they go through the same-origin /api/admin proxy so no token is visible here. */

export type VersionDto = {
  lessonId: string;
  number: number;
  status: VersionStatus;
  rowVersion: number;
  content: unknown;
  authorId: string | null;
  updatedAt: string;
};
export type LessonSummary = {
  id: string; slug: string; title: string; level: string; order: number;
  publishedNumber: number | null; latestNumber: number; latestStatus: VersionStatus; archived: boolean;
};
export type AdminRole = { id: string; key: string | null; name: string; permissions: Permission[] };
export type AdminUser = { id: string; email: string; name: string; roleIds: string[] };
export type AuditEntry = { id: string; actorId: string | null; actorName: string | null; action: string; entity: string; entityId: string; createdAt: string; detail?: Record<string, unknown> | null };

/** The API refused the content (400) with a list of problems. */
export class ValidationFailed extends Error {
  constructor(readonly errors: { path: string; message: string }[]) {
    super("Nội dung chưa hợp lệ");
  }
}

/** Someone else saved first (409): `latest` is the newer lesson version the API returned, when it sent one; `body` is the raw 409 body (the XP config has no version fields). */
export class Conflict extends Error {
  constructor(readonly latest: VersionDto | null, message: string, readonly body: unknown = null) {
    super(message);
  }
}

/** The API answered 2xx but the body is not the expected shape: the change may well have been saved. */
export class UnexpectedResponse extends Error {
  constructor() {
    super("Phản hồi không đúng dạng mong đợi");
  }
}

/** The newer XP config out of a 409, or null when the body is not one. */
export const xpConflictConfig = (error: Conflict): XpConfigAdmin | null => {
  const parsed = xpConfigAdminSchema.safeParse(error.body);
  return parsed.success ? parsed.data : null;
};

/** The newer game XP config out of a 409, or null when the body is not one. */
export const gameXpConflictConfig = (error: Conflict): GameXpConfigAdmin | null => {
  const parsed = gameXpConfigAdminSchema.safeParse(error.body);
  return parsed.success ? parsed.data : null;
};

/** The API refused the action (403) and said why. */
export class Forbidden extends ApiError {
  constructor(readonly reason: string) {
    super(403, reason);
  }
}

const isVersion = (v: unknown): v is VersionDto =>
  typeof v === "object" && v !== null && "rowVersion" in v && "content" in v && "number" in v;

const send = async (method: string, path: string, body?: unknown): Promise<unknown> => {
  const res = await fetch(`/api/admin/${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const text = await res.text();
  const json: unknown = text === "" ? null : JSON.parse(text);
  if (res.ok) return json;
  if (res.status === 400 && typeof json === "object" && json !== null && "errors" in json && Array.isArray(json.errors)) {
    throw new ValidationFailed(json.errors as { path: string; message: string }[]);
  }
  // "Forbidden" is the guard's bare answer for a missing permission; anything else is a reason to show.
  if (res.status === 403 && typeof json === "object" && json !== null && "message" in json && typeof json.message === "string" && json.message !== "Forbidden") {
    throw new Forbidden(json.message);
  }
  if (res.status === 409) {
    const message = typeof json === "object" && json !== null && "message" in json && typeof json.message === "string" ? json.message : "Xung đột";
    throw new Conflict(isVersion(json) ? json : null, message, json);
  }
  throw new ApiError(res.status, `Admin API ${method} ${path} responded ${res.status}`);
};

const lessonPath = (id: string, number?: number): string =>
  `lessons/${encodeURIComponent(id)}${number === undefined ? "" : `/versions/${number}`}`;

/** The header link and the admin shell both ask on every page; one request serves them for 30 s. */
const sharedPermissions = sharedCall(
  async (): Promise<Permission[]> => ((await send("GET", "me")) as { permissions: Permission[] }).permissions,
  30_000,
);

/** Call after sign-in or sign-out so the next check reads the new account. */
export const forgetAdminPermissions = (): void => sharedPermissions.reset();

const programPath = (id: string): string => `programs/${encodeURIComponent(id)}`;
const placementsPath = (type: UnitType, id: string): string => `units/${type}/${encodeURIComponent(id)}/placements`;

export const adminApi = {
  programs: async () => (await send("GET", "programs")) as Program[],
  program: async (id: string) => (await send("GET", programPath(id))) as ProgramDetail,
  createProgram: async (program: ProgramCreate) => (await send("POST", "programs", program)) as ProgramDetail,
  updateProgram: async (id: string, program: ProgramUpdate) => (await send("PUT", programPath(id), program)) as ProgramDetail,
  deleteProgram: async (id: string) => void (await send("DELETE", programPath(id))),
  saveGroups: async (id: string, rowVersion: number, groups: GroupInput[]) =>
    (await send("PUT", `${programPath(id)}/groups`, { rowVersion, groups })) as ProgramDetail,
  units: async (id: string) => (await send("GET", `${programPath(id)}/units`)) as Unit[],
  orderUnits: async (id: string, groupId: string, units: UnitRef[]) =>
    void (await send("PUT", `${programPath(id)}/groups/${encodeURIComponent(groupId)}/order`, { units })),
  placements: async (type: UnitType, id: string) => (await send("GET", placementsPath(type, id))) as UnitPlacement[],
  savePlacements: async (type: UnitType, id: string, placements: PlacementInput[]) =>
    (await send("PUT", placementsPath(type, id), { placements })) as UnitPlacement[],
  levelScales: async () => (await send("GET", "level-scales")) as LevelScale[],
  createLevelScale: async (scale: LevelScaleInput) => (await send("POST", "level-scales", scale)) as LevelScale,
  updateLevelScale: async (id: string, scale: LevelScaleInput) => (await send("PUT", `level-scales/${encodeURIComponent(id)}`, scale)) as LevelScale,
  permissions: (): Promise<Permission[]> => sharedPermissions(),
  lessons: async () => (await send("GET", "lessons")) as LessonSummary[],
  versions: async (id: string) => (await send("GET", `${lessonPath(id)}/versions`)) as VersionDto[],
  exportLessons: async (ids: readonly string[], source: ExportSource) =>
    exportResultSchema.parse(await send("GET", `lessons/export?${new URLSearchParams({ ids: ids.join(","), source })}`)),
  previewImport: async (content: unknown, placement?: PlacementInput) =>
    importPreviewSchema.parse(await send("POST", "lessons/import/preview", { content, ...(placement ? { placement } : {}) })),
  importLesson: async (content: unknown, expectedLatest: number | null, placement?: PlacementInput) =>
    (await send("POST", "lessons/import", { content, expectedLatest, ...(placement ? { placement } : {}) })) as VersionDto,
  create: async (content: unknown, placement?: PlacementInput) =>
    (await send("POST", "lessons", { content, ...(placement ? { placement } : {}) })) as VersionDto,
  newDraft: async (id: string) => (await send("POST", `${lessonPath(id)}/versions`)) as VersionDto,
  save: async (id: string, number: number, content: unknown, rowVersion: number) =>
    (await send("PUT", lessonPath(id, number), { content, rowVersion })) as VersionDto,
  submit: async (id: string, number: number, rowVersion: number) =>
    (await send("POST", `${lessonPath(id, number)}/submit`, { rowVersion })) as VersionDto,
  publish: async (id: string, number: number, rowVersion: number) =>
    (await send("POST", `${lessonPath(id, number)}/publish`, { rowVersion })) as VersionDto,
  archive: async (id: string) => void (await send("POST", `${lessonPath(id)}/archive`)),
  users: async ({ q, roleId, page }: { q: string; roleId: string; page: number }) => {
    const query = new URLSearchParams({ ...(q ? { q } : {}), ...(roleId ? { roleId } : {}), page: String(page) });
    return (await send("GET", `users?${query}`)) as AdminPage<AdminUser>;
  },
  roles: async () => (await send("GET", "roles")) as AdminRole[],
  setUserRoles: async (userId: string, roleIds: string[]) => void (await send("PUT", `users/${encodeURIComponent(userId)}/roles`, { roleIds })),
  createRole: async (name: string, permissions: Permission[]) => (await send("POST", "roles", { name, permissions })) as AdminRole,
  updateRole: async (id: string, name: string, permissions: Permission[]) =>
    (await send("PUT", `roles/${encodeURIComponent(id)}`, { name, permissions })) as AdminRole,
  vocab: async (query: string) => (await send("GET", `vocab${query}`)) as AdminVocabPage,
  vocabBulk: async (action: VocabBulkAction, items: { id: string; rowVersion: number }[]) => (await send("POST", "vocab/bulk", { action, items })) as VocabBulkResult,
  vocabWord: async (id: string) => (await send("GET", `vocab/${encodeURIComponent(id)}`)) as AdminVocabWord,
  topics: async () => (await send("GET", "topics")) as TopicList,
  saveTopics: async (input: TopicsInput) => (await send("PUT", "topics", input)) as TopicList,
  importVocab: async (rows: Record<string, string>[], programId: string | null, dryRun: boolean) =>
    (await send("POST", "vocab/import", { rows, programId, dryRun })) as VocabImportResult,
  createVocab: async (word: VocabNewWord) => (await send("POST", "vocab", word)) as AdminVocabWord,
  saveVocab: async (id: string, edit: VocabEdit) => (await send("PUT", `vocab/${encodeURIComponent(id)}`, edit)) as AdminVocabWord,
  moveVocab: async (id: string, move: "submit" | "publish" | "hide", rowVersion: number) =>
    (await send("POST", `vocab/${encodeURIComponent(id)}/${move}`, { rowVersion })) as AdminVocabWord,
  courseDecks: async () => (await send("GET", "course")) as AdminCourseDeck[],
  courseLesson: async (id: string) => (await send("GET", `course/lessons/${encodeURIComponent(id)}`)) as AdminCourseLesson,
  courseExport: async (deckId: string): Promise<unknown> => send("GET", `course/decks/${encodeURIComponent(deckId)}/export`),
  courseImport: async (file: unknown, dryRun: boolean, placement?: CoursePlacement) =>
    (await send("POST", "course/import", { file, dryRun, ...(placement ? { placement } : {}) })) as CourseImportResult,
  publishCourseDeck: async (deckId: string) => (await send("POST", `course/decks/${encodeURIComponent(deckId)}/publish`)) as { published: number },
  moveCourseLesson: async (id: string, move: "submit" | "publish" | "hide", rowVersion: number) =>
    (await send("POST", `course/lessons/${encodeURIComponent(id)}/${move}`, { rowVersion })) as AdminCourseLessonRow,
  memoryConfig: async () => (await send("GET", "game-config/memory")) as MemoryGameConfigAdmin,
  saveMemoryConfig: async (style: MemoryStyle) => (await send("PUT", "game-config/memory", { style })) as MemoryGameConfigAdmin,
  xpConfig: async () => xpConfigAdminSchema.parse(await send("GET", "xp-config")),
  saveXpConfig: async (update: XpConfigUpdate): Promise<XpConfigAdmin> => {
    const parsed = xpConfigAdminSchema.safeParse(await send("PUT", "xp-config", update));
    if (!parsed.success) throw new UnexpectedResponse();
    return parsed.data;
  },
  gameXpConfig: async () => gameXpConfigAdminSchema.parse(await send("GET", "game-xp-config")),
  saveGameXpConfig: async (update: { config: GameXpConfig; rowVersion: number }): Promise<GameXpConfigAdmin> => {
    const parsed = gameXpConfigAdminSchema.safeParse(await send("PUT", "game-xp-config", update));
    if (!parsed.success) throw new UnexpectedResponse();
    return parsed.data;
  },
  overview: async ({ range, userId }: OverviewQuery) => {
    const query = new URLSearchParams({ range, ...(userId ? { userId } : {}) });
    return (await send("GET", `overview?${query}`)) as Overview;
  },
  audit: async ({ page, ...filters }: { action: string; q: string; from: string; to: string; page: number }) => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));
    query.set("page", String(page));
    return (await send("GET", `audit?${query}`)) as AdminPage<AuditEntry>;
  },
};
