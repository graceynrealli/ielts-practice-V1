import { BadRequestException } from "@nestjs/common";
import type { CourseDeckInfo, CoursePlacement } from "@ielts/shared";
import { levelSchema } from "@ielts/shared";
import type { GroupRow, ProgramStore } from "../programs/program-store";

/** The program whose level groups take decks that nobody placed. */
const CEFR_PROGRAM = "cefr";
const MAX_DECK_ID = 60;

export type Spot = { group: GroupRow; levelCode: string | null };

const invalid = (path: string, message: string) => new BadRequestException({ errors: [{ path, message }] });

/** The group and level a placement names; 400 when one of them does not exist. */
export const resolvePlacement = async (store: ProgramStore, { programId, groupId, levelCode }: CoursePlacement): Promise<Spot> => {
  const program = (await store.listPrograms()).find((p) => p.id === programId);
  if (!program) throw invalid("placement.programId", "Không có khoá này");
  const group = (await store.listGroups(programId)).find((g) => g.id === groupId);
  if (!group) throw invalid("placement.groupId", "Không có nhóm này trong khoá");
  if (levelCode !== null) {
    const scale = (await store.listScales()).find((s) => s.id === program.levelScaleId);
    if (!scale?.levels.some((l) => l.code === levelCode)) throw invalid("placement.levelCode", "Không có trình độ này trong khoá");
  }
  return { group, levelCode };
};

/** The deck of the group (R12), or the one it gets with its first card lesson. */
export const deckIdOf = (group: GroupRow): string =>
  group.deckId ?? `${group.programId}-${group.code}`.slice(0, MAX_DECK_ID).replace(/-+$/, "");

/** The deck a new group deck starts as. Learners see it only when it has a CEFR level. */
export const newGroupDeck = ({ group, levelCode }: Spot): CourseDeckInfo => {
  const level = levelSchema.safeParse(levelCode);
  return { id: deckIdOf(group), level: level.success ? level.data : null, title: group.name.slice(0, 80), order: 1 };
};

/** The group of a deck nobody placed: the one it is linked to, else one in the CEFR program. null when it has no level. */
const groupOfDeck = async (store: ProgramStore, deck: CourseDeckInfo): Promise<Spot | null> => {
  const programs = await store.listPrograms();
  const ids = [CEFR_PROGRAM, ...programs.map((p) => p.id).filter((id) => id !== CEFR_PROGRAM)];
  for (const programId of ids) {
    const linked = (await store.listGroups(programId)).find((g) => g.deckId === deck.id);
    if (linked) return { group: linked, levelCode: deck.level };
  }
  const program = programs.find((p) => p.id === CEFR_PROGRAM);
  if (!program || deck.level === null) return null;
  const groups = await store.listGroups(CEFR_PROGRAM);
  const code = deck.level.toLowerCase();
  const free = groups.find((g) => g.code === code && g.deckId === null);
  if (free) {
    await store.linkDeck(free.id, deck.id);
    return { group: { ...free, deckId: deck.id }, levelCode: deck.level };
  }
  // The level's group already has a deck: this one gets a group of its own, as the migration did.
  const own = `${code}-${deck.id}`.slice(0, MAX_DECK_ID).replace(/-+$/, "");
  const at = groups.reduce((last, g, index) => (g.code === code || g.code.startsWith(`${code}-`) ? index + 1 : last), groups.length);
  const next = [...groups.slice(0, at), { code: own, name: deck.title, description: "" }, ...groups.slice(at)];
  await store.saveGroups(CEFR_PROGRAM, program.rowVersion, next.map((g) => ({ ...("id" in g ? { id: g.id } : {}), code: g.code, name: g.name, description: g.description })));
  const created = (await store.listGroups(CEFR_PROGRAM)).find((g) => g.code === own);
  if (!created) return null;
  await store.linkDeck(created.id, deck.id);
  return { group: { ...created, deckId: deck.id }, levelCode: deck.level };
};

/**
 * Gives every card lesson that has no placement yet its origin placement, at the end of its group.
 * Lessons already placed stay where they are, so running it again changes nothing.
 */
export const placeCardLessons = async (store: ProgramStore, deck: CourseDeckInfo, lessonIds: readonly string[], chosen: Spot | null): Promise<void> => {
  const unplaced: string[] = [];
  for (const id of lessonIds) {
    if ((await store.listUnits({ unit: { type: "cards", id } })).length === 0) unplaced.push(id);
  }
  if (unplaced.length === 0) return;
  const spot = chosen ?? (await groupOfDeck(store, deck));
  if (!spot) return;
  const { programId, id: groupId } = spot.group;
  if (chosen && chosen.group.deckId === null) await store.linkDeck(groupId, deck.id);
  const taken = (await store.listUnits({ programId })).filter((u) => u.groupId === groupId).map((u) => u.position);
  let position = Math.max(0, ...taken);
  for (const id of unplaced) {
    position += 1;
    await store.replacePlacements({ type: "cards", id }, [{ programId, groupId, levelCode: spot.levelCode, position }]);
  }
};
