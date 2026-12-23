import { describe, expect, it } from "vitest";
import { createRng, type GameWord } from "../core";
import { buildMemoryBoards, type MemoryCard } from "./deck";
import { initialMemoryGame, memoryEvent, memoryReducer, memoryReview, type MemoryGameState } from "./engine";
import { MEMORY_RULES, MEMORY_WORD_COUNT, memoryStars } from "./rules";

const words: GameWord[] = Array.from({ length: MEMORY_WORD_COUNT }, (_, i) => ({ id: `w${i}`, word: `word${i}`, meaningVi: `nghĩa ${i}`, level: "A1" }));
const boards = buildMemoryBoards(words, createRng(1));
const start = initialMemoryGame(boards);
const tick = (s: MemoryGameState, ms: number) => memoryReducer(s, { type: "tick", ms });
const flip = (s: MemoryGameState, card: MemoryCard) => memoryReducer(s, { type: "flip", cardId: card.cardId });
const playing = (s: MemoryGameState) => tick(s, s.phaseMs);
const card = (s: MemoryGameState, wordId: string, side: "word" | "meaning") => s.boards[s.board]!.find((c) => c.wordId === wordId && c.side === side)!;
const ids = (s: MemoryGameState) => [...new Set(s.boards[s.board]!.map((c) => c.wordId))];
const match = (s: MemoryGameState, id: string) => flip(flip(s, card(s, id, "word")), card(s, id, "meaning"));
const miss = (s: MemoryGameState) => { const [a, b] = ids(s).filter((id) => !s.matched.includes(id)); return flip(flip(s, card(s, a!, "word")), card(s, b!, "meaning")); };
const clearBoard = (s: MemoryGameState) => ids(s).reduce(match, s);

describe("memory boards", () => {
  it("deals 4, 6, then 8 pairs, at most five boards", () => {
    expect(boards.map((b) => b.length / 2)).toEqual([4, 6, 8, 8, 8]);
    expect(MEMORY_WORD_COUNT).toBe(34);
  });
  it("drops the words that do not fill a board", () => {
    expect(buildMemoryBoards(words.slice(0, 13), createRng(2)).map((b) => b.length / 2)).toEqual([4, 6]);
    expect(buildMemoryBoards(words.slice(0, 3), createRng(2))).toEqual([]);
  });
});

describe("memory game", () => {
  it("shows the board before play and does not run the clock meanwhile", () => {
    expect(start).toMatchObject({ phase: "peek", phaseMs: 3000, timeMs: 120_000 });
    expect(flip(start, start.boards[0]![0]!)).toBe(start);
    expect(tick(start, 1000)).toMatchObject({ phase: "peek", phaseMs: 2000, timeMs: 120_000 });
    expect(playing(start)).toMatchObject({ phase: "play", timeMs: 120_000 });
  });
  it("scores pairs in a row, capped", () => {
    let s = playing(start);
    s = match(s, ids(s)[0]!);
    expect(s).toMatchObject({ score: 10, streak: 1, moves: 1, open: [] });
    s = match(s, ids(s)[1]!);
    expect(s).toMatchObject({ score: 25, streak: 2, bestStreak: 2 });
  });
  it("turns a wrong pair back after a moment and resets the streak", () => {
    let s = playing(start);
    s = miss(match(s, ids(s)[0]!));
    expect(s).toMatchObject({ phase: "miss", streak: 0, moves: 2 });
    expect(s.open).toHaveLength(2);
    expect(tick(s, MEMORY_RULES.missMs)).toMatchObject({ phase: "play", open: [], timeMs: 120_000 - MEMORY_RULES.missMs });
  });
  it("does not make the learner wait after a miss", () => {
    const s = miss(playing(start));
    const other = s.boards[0]!.find((c) => !s.open.includes(c.cardId))!;
    expect(flip(s, other)).toMatchObject({ phase: "play", open: [other.cardId] });
  });
  it("ignores a matched card and the same card twice", () => {
    let s = playing(start);
    const id = ids(s)[0]!;
    const open = flip(s, card(s, id, "word"));
    expect(flip(open, card(s, id, "word"))).toBe(open);
    s = match(s, id);
    expect(flip(s, card(s, id, "word"))).toBe(s);
  });
  it("adds the board bonus and deals the next board", () => {
    const s = clearBoard(playing(start));
    expect(s).toMatchObject({ phase: "cleared", score: 10 + 15 + 20 + 25 + 50 });
    expect(tick(s, MEMORY_RULES.clearMs)).toMatchObject({ phase: "peek", board: 1, open: [] });
  });
  it("ends when the last board is cleared", () => {
    let s = initialMemoryGame(boards.slice(0, 1));
    s = clearBoard(playing(s));
    expect(s.phase).toBe("over");
  });
  it("ends when the time runs out and then ignores everything", () => {
    const s = tick(playing(start), MEMORY_RULES.durationMs);
    expect(s).toMatchObject({ phase: "over", timeMs: 0 });
    expect(tick(s, 1000)).toBe(s);
    expect(flip(s, s.boards[0]![0]!)).toBe(s);
  });
  it("says what changed, for sound and vibration", () => {
    const p = playing(start);
    const id = ids(p)[0]!;
    const open = flip(p, card(p, id, "word"));
    expect(memoryEvent(p, open)).toBe("flip");
    expect(memoryEvent(open, flip(open, card(p, id, "meaning")))).toBe("match");
    const [a, b] = ids(p);
    expect(memoryEvent(flip(p, card(p, a!, "word")), flip(flip(p, card(p, a!, "word")), card(p, b!, "meaning")))).toBe("miss");
    expect(memoryEvent(p, clearBoard(p))).toBe("clear");
    expect(memoryEvent(p, tick(p, MEMORY_RULES.durationMs))).toBe("over");
    expect(memoryEvent(p, tick(p, 100))).toBeNull();
  });
  it("lists the words met, marking the ones missed", () => {
    let s = playing(start);
    s = miss(match(s, ids(s)[0]!));
    const review = memoryReview(s);
    expect(review.filter((r) => r.missed)).toHaveLength(2);
    expect(review).toHaveLength(3);
    expect(review[0]).toMatchObject({ missed: false, word: expect.stringMatching(/^word/), meaning: expect.stringMatching(/^nghĩa/) });
  });
  it("gives stars at 8, 14 and 20 pairs", () => {
    expect([7, 8, 14, 20].map(memoryStars)).toEqual([0, 1, 2, 3]);
  });
});
