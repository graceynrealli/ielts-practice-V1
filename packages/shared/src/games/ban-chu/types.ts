export type BanChuWord = { id: string; word: string; meaningVi: string };

/** A bubble on the board. A rock (a missed shot) has no word and colour -1. */
export type BanChuBubble = { id: number; row: number; col: number; word: BanChuWord | null; color: number };

export type Point = { x: number; y: number };
export type Cell = { row: number; col: number };
