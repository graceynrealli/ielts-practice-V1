import type { ProgressEntry } from "@ielts/shared";

/** Sideways shift, in dp, of the nodes on the winding path (repeats every 6 nodes). */
const PATTERN = [0, -46, 46, -30, 30, 0] as const;
export const NODE_WIDTH = 82;
/** Room kept free at each screen edge. */
const EDGE_GAP = 16;

/** Shift of node `index`, squeezed so the node never leaves a screen of `width` dp. */
export const pathOffset = (index: number, width: number): number => {
  const base = PATTERN[((index % PATTERN.length) + PATTERN.length) % PATTERN.length] ?? 0;
  const room = Math.max(0, (width - NODE_WIDTH) / 2 - EDGE_GAP);
  return Math.max(-room, Math.min(room, base)) + 0; // + 0 turns -0 into 0
};

export type NodeState = "done" | "current" | "todo";

/**
 * done = completed lesson; current = the lesson "Học tiếp" points to (`currentId`); everything else todo.
 * `progress` null (not loaded or failed) gives only todo, so the path still works without progress.
 */
export const nodeState = (
  lessonId: string,
  currentId: string | null,
  progress: ReadonlyMap<string, ProgressEntry> | null,
): NodeState => {
  if (!progress) return "todo";
  if (progress.get(lessonId)?.status === "completed") return "done";
  return lessonId === currentId ? "current" : "todo";
};

/** Side of the mascot next to the current node: opposite to the node's shift, so it stays on screen. */
export const mascotSide = (offset: number): "left" | "right" => (offset > 0 ? "left" : "right");
