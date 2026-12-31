import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { programStatusSchema, type UnitRef } from "@ielts/shared";
import type { GroupRow, GroupWrite, ProgramPatch, ProgramRow, ProgramStore, ScaleRow, UnitRow } from "./program-store";

const unitColumn = (unit: UnitRef): Prisma.ProgramUnitWhereInput => (unit.type === "lesson" ? { lessonId: unit.id } : { cardLessonId: unit.id });
const isTaken = (error: unknown): boolean => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

/** true when created, false when the id is taken. */
const created = async (write: Promise<unknown>): Promise<boolean> => {
  try {
    await write;
    return true;
  } catch (error) {
    if (isTaken(error)) return false;
    throw error;
  }
};

const levelRows = (levels: ScaleRow["levels"]) => levels.map((l, index) => ({ code: l.code, name: l.name, sortOrder: index + 1 }));

@Injectable()
export class PrismaProgramStore implements ProgramStore, OnModuleDestroy {
  private readonly db = new PrismaClient();

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
  }

  async listScales(): Promise<ScaleRow[]> {
    const scales = await this.db.levelScale.findMany({ include: { levels: { orderBy: { sortOrder: "asc" } } }, orderBy: { id: "asc" } });
    return scales.map((s) => ({ id: s.id, name: s.name, rowVersion: s.rowVersion, levels: s.levels.map(({ code, name }) => ({ code, name })) }));
  }

  async createScale(scale: Omit<ScaleRow, "rowVersion">): Promise<boolean> {
    return created(this.db.levelScale.create({ data: { id: scale.id, name: scale.name, levels: { create: levelRows(scale.levels) } } }));
  }

  async updateScale(id: string, rowVersion: number, scale: Pick<ScaleRow, "name" | "levels">): Promise<boolean> {
    return this.db.$transaction(async (tx) => {
      const { count } = await tx.levelScale.updateMany({ where: { id, rowVersion }, data: { name: scale.name, rowVersion: { increment: 1 } } });
      if (count === 0) return false;
      await tx.level.deleteMany({ where: { scaleId: id } });
      await tx.level.createMany({ data: levelRows(scale.levels).map((level) => ({ ...level, scaleId: id })) });
      return true;
    });
  }

  async listPrograms(): Promise<ProgramRow[]> {
    const rows = await this.db.program.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
    return rows.map((p) => ({ ...p, status: programStatusSchema.parse(p.status) }));
  }

  async listGroups(programId: string): Promise<GroupRow[]> {
    return this.db.programGroup.findMany({ where: { programId }, orderBy: [{ sortOrder: "asc" }, { code: "asc" }] });
  }

  async createProgram(program: Omit<ProgramRow, "system" | "rowVersion">): Promise<boolean> {
    return created(this.db.program.create({ data: program }));
  }

  async updateProgram(id: string, rowVersion: number, patch: ProgramPatch): Promise<boolean> {
    const { count } = await this.db.program.updateMany({ where: { id, rowVersion }, data: { ...patch, rowVersion: { increment: 1 } } });
    return count > 0;
  }

  async deleteProgram(id: string): Promise<void> {
    await this.db.program.delete({ where: { id } });
  }

  async linkDeck(groupId: string, deckId: string): Promise<void> {
    await this.db.programGroup.update({ where: { id: groupId }, data: { deckId } });
  }

  async saveGroups(programId: string, rowVersion: number, groups: readonly GroupWrite[]): Promise<boolean> {
    return this.db.$transaction(async (tx) => {
      const { count } = await tx.program.updateMany({ where: { id: programId, rowVersion }, data: { rowVersion: { increment: 1 } } });
      if (count === 0) return false;
      await tx.programGroup.deleteMany({ where: { programId, id: { notIn: groups.flatMap((g) => (g.id ? [g.id] : [])) } } });
      for (const [index, { id, ...group }] of groups.entries()) {
        const data = { ...group, sortOrder: index + 1 };
        if (id) await tx.programGroup.update({ where: { id }, data });
        else await tx.programGroup.create({ data: { programId, ...data } });
      }
      return true;
    });
  }

  async listUnits(filter: { programId?: string; unit?: UnitRef } = {}): Promise<UnitRow[]> {
    const rows = await this.db.programUnit.findMany({
      where: { ...(filter.programId ? { programId: filter.programId } : {}), ...(filter.unit ? unitColumn(filter.unit) : {}) },
    });
    return rows.map((r) => ({
      programId: r.programId,
      groupId: r.groupId,
      // The database checks that exactly one of the two ids is set.
      type: r.lessonId ? "lesson" : "cards",
      unitId: r.lessonId ?? r.cardLessonId ?? "",
      levelCode: r.levelCode,
      position: r.position,
    }));
  }

  async setOrder(programId: string, groupId: string, units: readonly UnitRef[]): Promise<void> {
    await this.db.$transaction(
      units.map((unit, index) => this.db.programUnit.updateMany({ where: { programId, groupId, ...unitColumn(unit) }, data: { position: index + 1 } })),
    );
  }

  async replacePlacements(unit: UnitRef, placements: readonly Omit<UnitRow, "type" | "unitId">[]): Promise<void> {
    const id = unit.type === "lesson" ? { lessonId: unit.id } : { cardLessonId: unit.id };
    await this.db.$transaction([
      this.db.programUnit.deleteMany({ where: unitColumn(unit) }),
      // Field by field: a row read from listUnits carries `type` and `unitId` too.
      this.db.programUnit.createMany({
        data: placements.map(({ programId, groupId, levelCode, position }) => ({ programId, groupId, levelCode, position, ...id })),
      }),
    ]);
  }
}
