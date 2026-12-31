import { BadRequestException } from "@nestjs/common";
import type { GroupRow, ProgramStore, ScaleRow } from "./program-store";

export type PlacementAt = { programId: string; groupId: string; levelCode: string | null };
export type Spot = { group: GroupRow; levelCode: string | null; levels: ScaleRow["levels"] };

const invalid = (path: string, message: string) => new BadRequestException({ errors: [{ path, message }] });

/** The group and level a placement names; 400 when one of them does not exist. */
export const resolvePlacement = async (store: ProgramStore, { programId, groupId, levelCode }: PlacementAt): Promise<Spot> => {
  const program = (await store.listPrograms()).find((p) => p.id === programId);
  if (!program) throw invalid("placement.programId", "Không có khoá này");
  const group = (await store.listGroups(programId)).find((g) => g.id === groupId);
  if (!group) throw invalid("placement.groupId", "Không có nhóm này trong khoá");
  const levels = (await store.listScales()).find((s) => s.id === program.levelScaleId)?.levels ?? [];
  if (levelCode !== null && !levels.some((l) => l.code === levelCode)) throw invalid("placement.levelCode", "Không có trình độ này trong khoá");
  return { group, levelCode, levels };
};

/** The chosen level, else the unit's own level when the program's scale has it. */
export const levelAt = ({ levelCode, levels }: Spot, own: string | null): string | null =>
  levelCode ?? (levels.some((l) => l.code === own) ? own : null);

export const nextPosition = async (store: ProgramStore, { programId, id }: GroupRow): Promise<number> =>
  Math.max(0, ...(await store.listUnits({ programId })).filter((u) => u.groupId === id).map((u) => u.position)) + 1;
