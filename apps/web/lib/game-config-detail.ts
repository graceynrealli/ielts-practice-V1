import { MEMORY_STYLE_INFO, memoryStyleSchema } from "@ielts/shared";

const styleName = (side: unknown): string | null => {
  const parsed = memoryStyleSchema.safeParse((side as { style?: unknown } | null | undefined)?.style);
  return parsed.success ? MEMORY_STYLE_INFO[parsed.data].label : null;
};

/** Audit-log line for a change of board style; null for other entries. */
export const describeStyleDetail = (detail: Record<string, unknown> | null | undefined): string[] | null => {
  const before = styleName(detail?.["old"]);
  const after = styleName(detail?.["new"]);
  return before && after ? [`Kiểu: ${before} → ${after}`] : null;
};
