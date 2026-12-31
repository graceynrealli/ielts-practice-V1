/** The four addresses a lesson is written in (FEAT-038 AC13). Outside the client editor so that routes can read it. */
export const EDITOR_STEPS = [
  { id: "info", label: "Thông tin" },
  { id: "theory", label: "Lý thuyết" },
  { id: "exercises", label: "Bài tập" },
  { id: "preview", label: "Xem trước" },
] as const;
export type EditorStepId = (typeof EDITOR_STEPS)[number]["id"];

/** The address of a lesson that has not been saved yet. */
export const NEW_UNIT = "new";

export const unitPath = (courseId: string, unitId: string): string =>
  `/admin/courses/${encodeURIComponent(courseId)}/units/${encodeURIComponent(unitId)}`;

/** Where "new lesson" goes when no course was chosen. */
export const DEFAULT_COURSE = "grammar";
