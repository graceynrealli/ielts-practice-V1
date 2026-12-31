import { z } from "zod";

/** Programs, their groups, where content sits in them, and level scales (FEAT-038, api-contract.yaml). */
export const PROGRAM_NAME_MAX = 60;
export const PROGRAM_DESCRIPTION_MAX = 300;
export const GROUP_DESCRIPTION_MAX = 200;
export const GROUPS_MAX = 100;
export const PLACEMENTS_MAX = 20;
export const LEVELS_MAX = 30;
export const LEVEL_CODE_MAX = 12;
export const CODE_MAX = 40;

export const codeSchema = z
  .string()
  .max(CODE_MAX)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Chỉ gồm chữ thường không dấu, số và gạch nối");
export const programStatusSchema = z.enum(["draft", "open", "hidden"]);
export type ProgramStatus = z.infer<typeof programStatusSchema>;

const rowVersion = z.number().int().nonnegative();
const name = z.string().trim().min(1, "Chưa nhập tên").max(PROGRAM_NAME_MAX);
const programFields = {
  name,
  description: z.string().trim().max(PROGRAM_DESCRIPTION_MAX).default(""),
  levelScaleId: z.string().max(CODE_MAX).nullable().default(null),
  sortOrder: z.number().int().positive().optional(),
  status: programStatusSchema,
};
export const programCreateSchema = z.object({ id: codeSchema, ...programFields }).strict();
export type ProgramCreate = z.input<typeof programCreateSchema>;
export const programUpdateSchema = z.object({ rowVersion, ...programFields }).strict();
export type ProgramUpdate = z.input<typeof programUpdateSchema>;

export const groupInputSchema = z
  .object({ id: z.string().max(64).optional(), code: codeSchema, name, description: z.string().trim().max(GROUP_DESCRIPTION_MAX).default("") })
  .strict();
export type GroupInput = z.input<typeof groupInputSchema>;
export const groupsInputSchema = z.object({ rowVersion, groups: z.array(groupInputSchema).max(GROUPS_MAX) }).strict();

export const unitTypeSchema = z.enum(["lesson", "cards"]);
export type UnitType = z.infer<typeof unitTypeSchema>;
export const unitRefSchema = z.object({ type: unitTypeSchema, id: z.string().max(100) }).strict();
export type UnitRef = z.infer<typeof unitRefSchema>;
export const unitOrderSchema = z.object({ units: z.array(unitRefSchema).max(1000) }).strict();

export const placementInputSchema = z
  .object({ programId: z.string().max(CODE_MAX), groupId: z.string().max(64), levelCode: z.string().max(LEVEL_CODE_MAX).nullable().default(null) })
  .strict();
export type PlacementInput = z.input<typeof placementInputSchema>;
export const placementsInputSchema = z.object({ placements: z.array(placementInputSchema).max(PLACEMENTS_MAX) }).strict();

export const levelScaleInputSchema = z
  .object({
    id: codeSchema.optional(),
    rowVersion: rowVersion.optional(),
    name,
    levels: z
      .array(z.object({ code: z.string().trim().min(1, "Chưa nhập mã").max(LEVEL_CODE_MAX), name }).strict())
      .min(1, "Cần ít nhất một mức")
      .max(LEVELS_MAX),
  })
  .strict();
export type LevelScaleInput = z.input<typeof levelScaleInputSchema>;

export type Program = {
  id: string;
  name: string;
  description: string;
  levelScaleId: string | null;
  sortOrder: number;
  status: ProgramStatus;
  system: boolean;
  rowVersion: number;
  unitCount: number;
};
export type ProgramGroup = { id: string; code: string; name: string; description: string; unitCount: number };
export type ProgramDetail = Program & { groups: ProgramGroup[] };

export type UnitStatus = "draft" | "in_review" | "published" | "published_with_draft" | "hidden" | "archived";
export type Unit = UnitRef & {
  title: string;
  groupId: string;
  levelCode: string | null;
  position: number;
  status: UnitStatus;
  rowVersion: number | null;
};
export type UnitPlacement = { programId: string; groupId: string; levelCode: string | null; position: number };

export type ScaleLevel = { code: string; name: string; unitCount: number };
export type LevelScale = { id: string; name: string; rowVersion: number; levels: ScaleLevel[] };
