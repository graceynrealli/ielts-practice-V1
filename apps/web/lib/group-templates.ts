import { levelSchema, type GroupInput } from "@ielts/shared";

/** Ready-made groups for a new program (FEAT-038 AC9). */
export const GROUP_TEMPLATES: readonly { id: string; label: string; groups: readonly GroupInput[] }[] = [
  { id: "cefr", label: "Trình độ CEFR (A1–C2)", groups: levelSchema.options.map((level) => ({ code: level.toLowerCase(), name: level })) },
  {
    id: "ielts",
    label: "Kỹ năng IELTS",
    groups: ["Listening", "Reading", "Writing", "Speaking"].map((name) => ({ code: name.toLowerCase(), name })),
  },
  { id: "toeic", label: "TOEIC Part 1–7", groups: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ code: `part-${n}`, name: `Part ${n}` })) },
];

/** The template's groups that the list does not have yet, added at the end. */
export const withTemplate = <T extends { code: string }>(current: readonly T[], added: readonly GroupInput[]): (T | GroupInput)[] => [
  ...current,
  ...added.filter((group) => !current.some((g) => g.code === group.code)),
];
