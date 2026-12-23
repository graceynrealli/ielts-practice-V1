import { z } from "zod";

/** Board looks for Lật thẻ (all four approved 2026-12-23); the admin picks which one learners see. */
export const MEMORY_STYLES = ["cards", "seeds", "hive", "table"] as const;
export const memoryStyleSchema = z.enum(MEMORY_STYLES);
export type MemoryStyle = z.infer<typeof memoryStyleSchema>;
export const DEFAULT_MEMORY_STYLE: MemoryStyle = "cards";

export const MEMORY_STYLE_INFO: Record<MemoryStyle, { label: string; hint: string }> = {
  cards: { label: "Lá bài", hint: "Lá bài viền trắng, lưng chấm bi, có mặt Mầm." },
  seeds: { label: "Hạt tròn", hint: "Hạt mầm tròn, bóng. Chỗ cho chữ hẹp hơn." },
  hive: { label: "Tổ ong", hint: "Ô lục giác xếp so le." },
  table: { label: "Bàn bài", hint: "Bài rải hơi nghiêng trên bàn gỗ." },
};

/** Width divided by height of one card. */
export const MEMORY_CELL_RATIO: Record<MemoryStyle, number> = { cards: 0.75, seeds: 1, hive: 0.866, table: 0.75 };

export const memoryGameConfigSchema = z.object({ style: memoryStyleSchema }).strict();
export type MemoryGameConfig = z.infer<typeof memoryGameConfigSchema>;
export type MemoryGameConfigAdmin = MemoryGameConfig & { updatedBy: string | null; updatedAt: string | null };

/** Biggest card that keeps its shape and lets the whole board fit the space. */
export const memoryCellSize = (style: MemoryStyle, space: { width: number; height: number }, cols: number, rows: number, gap: number): { width: number; height: number } => {
  const ratio = MEMORY_CELL_RATIO[style];
  const hive = style === "hive";
  // Honeycomb: every other row is shifted half a cell, and rows overlap by a quarter of their height.
  const colSpan = hive ? cols + 0.5 : cols;
  const rowSpan = hive ? 1 + 0.75 * (rows - 1) : rows;
  const byWidth = (space.width - (cols - 1 + (hive ? 0.5 : 0)) * gap) / colSpan;
  const byHeight = ((space.height - (rows - 1) * gap) / rowSpan) * ratio;
  const width = Math.max(0, Math.floor(Math.min(byWidth, byHeight)));
  return { width, height: width / ratio };
};
