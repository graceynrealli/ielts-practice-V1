import { z } from "zod";

export const permissionSchema = z.enum([
  "lesson.read_draft",
  "lesson.edit",
  "lesson.submit",
  "lesson.publish",
  "lesson.archive",
  "user.manage",
  "role.manage",
  "audit.read",
  "xp.manage",
  "game.manage",
  "vocab.read",
  "vocab.edit",
  "vocab.publish",
  "program.manage",
  "stats.read",
]);
export type Permission = z.infer<typeof permissionSchema>;
export const ALL_PERMISSIONS: readonly Permission[] = permissionSchema.options;

export const versionStatusSchema = z.enum(["draft", "in_review", "published", "superseded"]);
export type VersionStatus = z.infer<typeof versionStatusSchema>;

export interface DefaultRole {
  key: string;
  name: string;
  permissions: readonly Permission[];
}

/** Roles created on first start. The admin role always keeps every permission. */
export const ADMIN_ROLE_KEY = "admin";
export const DEFAULT_ROLES: readonly DefaultRole[] = [
  { key: ADMIN_ROLE_KEY, name: "Quản trị", permissions: ALL_PERMISSIONS },
  { key: "editor", name: "Biên tập", permissions: ["lesson.read_draft", "lesson.edit", "lesson.submit", "vocab.read", "vocab.edit"] },
  { key: "reviewer", name: "Duyệt bài", permissions: ["lesson.read_draft", "lesson.publish", "vocab.read", "vocab.publish"] },
];

export const roleInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  permissions: z.array(permissionSchema),
});
export type RoleInput = z.infer<typeof roleInputSchema>;

export const saveContentSchema = z.object({
  content: z.unknown(),
  rowVersion: z.number().int().nonnegative().optional(),
});
export type SaveContent = z.infer<typeof saveContentSchema>;

/** Submit and publish act on the version the caller saw; a newer rowVersion answers 409. */
export const versionActionSchema = z.object({
  rowVersion: z.number().int().nonnegative(),
});
export type VersionAction = z.infer<typeof versionActionSchema>;

export const hasPermission = (granted: readonly Permission[], needed: Permission): boolean => granted.includes(needed);

/** Rows on one page of an admin list (FEAT-038 R13). */
export const ADMIN_PAGE_SIZE = 25;
export const ADMIN_SEARCH_MAX = 80;
const pageSchema = z.coerce.number().int().min(1).max(100_000).default(1);
const searchSchema = z.string().trim().max(ADMIN_SEARCH_MAX).default("");

export const adminUsersQuerySchema = z.object({ q: searchSchema, roleId: z.string().max(64).optional(), page: pageSchema }).strict();
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;

const daySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  // Rejects days that do not exist, such as 30 February, which Date would silently move to March.
  .refine((day) => { const date = new Date(`${day}T00:00:00Z`); return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day); }, "Ngày không hợp lệ");
export const adminAuditQuerySchema = z
  .object({ page: pageSchema, action: z.string().max(40).default(""), q: searchSchema, from: daySchema.optional(), to: daySchema.optional() })
  .strict();
export type AdminAuditQuery = z.infer<typeof adminAuditQuerySchema>;

export type AdminPage<T> = { items: T[]; total: number; page: number; pageSize: number };

/** FEAT-039: the admin overview page. */
export const OVERVIEW_RANGES = ["7d", "30d", "all"] as const;
export const overviewQuerySchema = z.object({ range: z.enum(OVERVIEW_RANGES).default("7d"), userId: z.string().min(1).max(64).optional() }).strict();
export type OverviewQuery = z.infer<typeof overviewQuerySchema>;
/** A lesson or exercise type needs this many attempts before it is ranked as weak. */
export const WEAK_MIN_ATTEMPTS = 3;
export const WEAK_LESSON_LIMIT = 10;

export type OverviewLearner = { userId: string; name: string; isAdmin: boolean; xp: number; currentStreak: number; lessonsPassed: number; lastActiveAt: string | null };
export type OverviewExerciseType = "choice" | "fill" | "fix" | "order" | "tap" | "translate" | "open";
export type Overview = {
  range: OverviewQuery["range"];
  learners: OverviewLearner[];
  learning: {
    attempts: number;
    lessonsPassed: number;
    xp: number;
    activeDays: number;
    currentStreak: number;
    /** One entry per day of the range (at most 30, oldest first); "all" shows the last 30 days. */
    daily: { day: string; attempts: number }[];
    byLevel: { difficulty: "easy" | "medium" | "hard"; passed: number }[];
  };
  weak: {
    minAttempts: number;
    lessons: { lessonId: string; title: string; attempts: number; wrongRate: number }[];
    exerciseTypes: { type: OverviewExerciseType; answered: number; wrong: number }[];
  };
  content: {
    lessons: { published: number; draft: number; inReview: number };
    vocab: { published: number; draft: number };
    coverage: { programId: string; programName: string; levels: { code: string; lessons: number }[] }[];
  };
};
