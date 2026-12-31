import { randomUUID } from "node:crypto";
import { levelSchema, type UnitRef } from "@ielts/shared";
import type { GroupRow, GroupWrite, ProgramPatch, ProgramRow, ProgramStore, ScaleRow, UnitRow } from "./program-store";

const IELTS_GROUPS = ["listening", "reading", "writing", "speaking", "chung"] as const;
const title = (code: string): string => `${code.charAt(0).toUpperCase()}${code.slice(1)}`;

/** In-memory ProgramStore for tests, starting with what migration 0015_programs creates. */
export class MemoryProgramStore implements ProgramStore {
  private readonly scales = new Map<string, ScaleRow>([
    ["cefr", { id: "cefr", name: "CEFR", rowVersion: 1, levels: levelSchema.options.map((code) => ({ code, name: code })) }],
  ]);
  private readonly programs = new Map<string, ProgramRow>(
    [["grammar", "Ngữ pháp"], ["cefr", "Từ vựng CEFR"], ["ielts", "IELTS"]].map(([id, name], index) => [
      id!,
      { id: id!, name: name!, description: "", levelScaleId: "cefr", sortOrder: index + 1, status: "open", system: true, rowVersion: 1 },
    ]),
  );
  private groups: GroupRow[] = [
    ...["grammar", "cefr"].flatMap((programId) =>
      levelSchema.options.map((level, index) => this.group(programId, level.toLowerCase(), level, index + 1)),
    ),
    ...IELTS_GROUPS.map((code, index) => this.group("ielts", code, title(code), index + 1)),
  ];
  private units: UnitRow[] = [];

  private group(programId: string, code: string, name: string, sortOrder: number): GroupRow {
    return { id: `${programId}-${code}`, programId, code, name, description: "", sortOrder, deckId: null };
  }

  /** Test setup: links a card deck to a group, as the migration does for existing decks. */
  linkDeck(groupId: string, deckId: string): void {
    this.groups = this.groups.map((g) => (g.id === groupId ? { ...g, deckId } : g));
  }

  async listScales(): Promise<ScaleRow[]> {
    return structuredClone([...this.scales.values()]);
  }
  async createScale(scale: Omit<ScaleRow, "rowVersion">): Promise<boolean> {
    if (this.scales.has(scale.id)) return false;
    this.scales.set(scale.id, { ...structuredClone(scale), rowVersion: 1 });
    return true;
  }
  async updateScale(id: string, rowVersion: number, scale: Pick<ScaleRow, "name" | "levels">): Promise<boolean> {
    const found = this.scales.get(id);
    if (!found || found.rowVersion !== rowVersion) return false;
    this.scales.set(id, { id, ...structuredClone(scale), rowVersion: rowVersion + 1 });
    return true;
  }

  async listPrograms(): Promise<ProgramRow[]> {
    return [...this.programs.values()].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)).map((p) => ({ ...p }));
  }
  async listGroups(programId: string): Promise<GroupRow[]> {
    return this.groups.filter((g) => g.programId === programId).sort((a, b) => a.sortOrder - b.sortOrder).map((g) => ({ ...g }));
  }
  async createProgram(program: Omit<ProgramRow, "system" | "rowVersion">): Promise<boolean> {
    if (this.programs.has(program.id)) return false;
    this.programs.set(program.id, { ...program, system: false, rowVersion: 1 });
    return true;
  }
  async updateProgram(id: string, rowVersion: number, patch: ProgramPatch): Promise<boolean> {
    const found = this.programs.get(id);
    if (!found || found.rowVersion !== rowVersion) return false;
    this.programs.set(id, { ...found, ...patch, rowVersion: rowVersion + 1 });
    return true;
  }
  async deleteProgram(id: string): Promise<void> {
    this.programs.delete(id);
    this.groups = this.groups.filter((g) => g.programId !== id);
  }
  async saveGroups(programId: string, rowVersion: number, groups: readonly GroupWrite[]): Promise<boolean> {
    const program = this.programs.get(programId);
    if (!program || program.rowVersion !== rowVersion) return false;
    this.programs.set(programId, { ...program, rowVersion: rowVersion + 1 });
    const old = new Map(this.groups.filter((g) => g.programId === programId).map((g) => [g.id, g]));
    const next = groups.map((g, index) => {
      const kept = g.id ? old.get(g.id) : undefined;
      return { id: kept?.id ?? randomUUID(), programId, code: g.code, name: g.name, description: g.description, sortOrder: index + 1, deckId: kept?.deckId ?? null };
    });
    this.groups = [...this.groups.filter((g) => g.programId !== programId), ...next];
    return true;
  }

  async listUnits(filter: { programId?: string; unit?: UnitRef } = {}): Promise<UnitRow[]> {
    return this.units
      .filter((u) => !filter.programId || u.programId === filter.programId)
      .filter((u) => !filter.unit || (u.type === filter.unit.type && u.unitId === filter.unit.id))
      .map((u) => ({ ...u }));
  }
  async setOrder(programId: string, groupId: string, units: readonly UnitRef[]): Promise<void> {
    this.units = this.units.map((u) => {
      const index = units.findIndex((ref) => ref.type === u.type && ref.id === u.unitId);
      return u.programId === programId && u.groupId === groupId && index >= 0 ? { ...u, position: index + 1 } : u;
    });
  }
  async replacePlacements(unit: UnitRef, placements: readonly Omit<UnitRow, "type" | "unitId">[]): Promise<void> {
    this.units = [
      ...this.units.filter((u) => !(u.type === unit.type && u.unitId === unit.id)),
      ...placements.map((p) => ({ ...p, type: unit.type, unitId: unit.id })),
    ];
  }
}
