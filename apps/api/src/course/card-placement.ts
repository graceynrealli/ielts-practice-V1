import { createHash } from "node:crypto";
import type { CourseDeckInfo } from "@ielts/shared";
import { CODE_MAX, levelSchema, PROGRAM_NAME_MAX } from "@ielts/shared";
import { levelAt, nextPosition, type Spot } from "../programs/placement";
import type { GroupRow, ProgramStore } from "../programs/program-store";

/** The program whose level groups take decks that nobody placed. */
const CEFR_PROGRAM = "cefr";
const MAX_DECK_ID = 60;

/** The deck of the group (R12), or the one it gets with its first card lesson. */
export const deckIdOf = (group: GroupRow): string =>
  group.deckId ?? `${group.programId}-${group.code}`.slice(0, MAX_DECK_ID).replace(/-+$/, "");

/**
 * The deck a new group deck starts as. The learner's course tab is the CEFR program, so only its decks get a
 * level: a deck of any other program, which may not even be open, stays hidden (R12).
 */
export const newGroupDeck = ({ group, levelCode }: Spot, fileLevel?: string | null): CourseDeckInfo => {
  const level = group.programId === CEFR_PROGRAM ? levelSchema.safeParse(levelCode ?? fileLevel) : null;
  return { id: deckIdOf(group), level: level?.success ? level.data : null, title: group.name.slice(0, 80), order: 1 };
};

/** A group code for a deck's own group, within the limit the group form accepts; migration 0015 does the same. */
const ownGroupCode = (level: string, deckId: string): string => {
  const code = `${level}-${deckId}`;
  if (code.length <= CODE_MAX) return code;
  const hash = createHash("md5").update(deckId).digest("hex").slice(0, 8);
  return `${code.slice(0, CODE_MAX - hash.length - 1).replace(/-+$/, "")}-${hash}`;
};

/** The group of a deck nobody placed: the one it is linked to, else one in the CEFR program. null when it has no level. */
const groupOfDeck = async (store: ProgramStore, deck: CourseDeckInfo): Promise<Spot | null> => {
  const programs = await store.listPrograms();
  const ids = [CEFR_PROGRAM, ...programs.map((p) => p.id).filter((id) => id !== CEFR_PROGRAM)];
  for (const programId of ids) {
    const linked = (await store.listGroups(programId)).find((g) => g.deckId === deck.id);
    if (linked) return { group: linked, levelCode: deck.level, levels: [] };
  }
  const program = programs.find((p) => p.id === CEFR_PROGRAM);
  if (!program || deck.level === null) return null;
  const groups = await store.listGroups(CEFR_PROGRAM);
  const code = deck.level.toLowerCase();
  const free = groups.find((g) => g.code === code && g.deckId === null);
  if (free) {
    await store.linkDeck(free.id, deck.id);
    return { group: { ...free, deckId: deck.id }, levelCode: deck.level, levels: [] };
  }
  // The level's group already has a deck: this one gets a group of its own, as the migration did.
  const own = ownGroupCode(code, deck.id);
  const at = groups.reduce((last, g, index) => (g.code === code || g.code.startsWith(`${code}-`) ? index + 1 : last), groups.length);
  const next = [...groups.slice(0, at), { code: own, name: deck.title.slice(0, PROGRAM_NAME_MAX), description: "" }, ...groups.slice(at)];
  await store.saveGroups(CEFR_PROGRAM, program.rowVersion, next.map((g) => ({ ...("id" in g ? { id: g.id } : {}), code: g.code, name: g.name, description: g.description })));
  const created = (await store.listGroups(CEFR_PROGRAM)).find((g) => g.code === own);
  if (!created) return null;
  await store.linkDeck(created.id, deck.id);
  return { group: { ...created, deckId: deck.id }, levelCode: deck.level, levels: [] };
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
  let position = await nextPosition(store, spot.group);
  const levelCode = levelAt(spot, deck.level);
  for (const id of unplaced) {
    await store.replacePlacements({ type: "cards", id }, [{ programId, groupId, levelCode, position }]);
    position += 1;
  }
};
