import type { ProgramStatus, UnitRef, UnitType } from "@ielts/shared";

export type ScaleRow = { id: string; name: string; rowVersion: number; levels: { code: string; name: string }[] };
export type ProgramRow = {
  id: string;
  name: string;
  description: string;
  levelScaleId: string | null;
  sortOrder: number;
  status: ProgramStatus;
  system: boolean;
  rowVersion: number;
};
export type GroupRow = { id: string; programId: string; code: string; name: string; description: string; sortOrder: number; deckId: string | null };
export type UnitRow = { programId: string; groupId: string; type: UnitType; unitId: string; levelCode: string | null; position: number };
export type ProgramPatch = Omit<ProgramRow, "id" | "system" | "rowVersion">;
/** `id` is missing for a new group. */
export type GroupWrite = { id?: string; code: string; name: string; description: string };

/** Persistence for programs, groups, placements and level scales; the rules live in ProgramsService. */
export type ProgramStore = {
  /** Levels in scale order. */
  listScales(): Promise<ScaleRow[]>;
  /** false when the id is taken. */
  createScale(scale: Omit<ScaleRow, "rowVersion">): Promise<boolean>;
  /** false when the row version no longer matches. */
  updateScale(id: string, rowVersion: number, scale: Pick<ScaleRow, "name" | "levels">): Promise<boolean>;
  /** By `sortOrder`. */
  listPrograms(): Promise<ProgramRow[]>;
  /** By `sortOrder`. */
  listGroups(programId: string): Promise<GroupRow[]>;
  /** false when the id is taken. */
  createProgram(program: Omit<ProgramRow, "system" | "rowVersion">): Promise<boolean>;
  updateProgram(id: string, rowVersion: number, patch: ProgramPatch): Promise<boolean>;
  deleteProgram(id: string): Promise<void>;
  /** Replaces the program's groups, ordered as given, and bumps the program's row version; false when stale. */
  saveGroups(programId: string, rowVersion: number, groups: readonly GroupWrite[]): Promise<boolean>;
  /** Links a card deck to a group (R12): the deck takes the group's card lessons. */
  linkDeck(groupId: string, deckId: string): Promise<void>;
  listUnits(filter?: { programId?: string; unit?: UnitRef }): Promise<UnitRow[]>;
  /** Numbers the units of the group 1, 2, 3… in the order given. */
  setOrder(programId: string, groupId: string, units: readonly UnitRef[]): Promise<void>;
  /** Replaces every placement of one unit. */
  replacePlacements(unit: UnitRef, placements: readonly Omit<UnitRow, "type" | "unitId">[]): Promise<void>;
};

export const PROGRAM_STORE = Symbol("PROGRAM_STORE");
