import type { UnitRef } from "@ielts/shared";

/** The group's units in their new order after one of them moves a step. */
export const moveUnit = (units: readonly UnitRef[], unit: UnitRef, by: -1 | 1): UnitRef[] => {
  const next = units.map(({ type, id }) => ({ type, id }));
  const from = next.findIndex((u) => u.type === unit.type && u.id === unit.id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= next.length) return next;
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
};
