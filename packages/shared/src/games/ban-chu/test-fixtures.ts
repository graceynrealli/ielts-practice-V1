import type { BanChuBubble, BanChuWord } from "./types";

export const word = (name: string): BanChuWord => ({ id: name, word: name, meaningVi: `nghĩa ${name}` });

const letter = (n: number): string => String.fromCharCode(97 + n);
export const manyWords: BanChuWord[] = Array.from({ length: 80 }, (_, i) => word(`w${letter(Math.floor(i / 26))}${letter(i % 26)}`));

export const bubble = (id: number, row: number, col: number, color: number, name = `b${id}`): BanChuBubble => ({
  id, row, col, color, word: color < 0 ? null : word(name),
});
export const rock = (id: number, row: number, col: number): BanChuBubble => bubble(id, row, col, -1);
