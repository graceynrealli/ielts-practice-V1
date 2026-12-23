import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Speech from "expo-speech";
import { createRng, WORD_SEARCH_LEVELS } from "@ielts/shared";

import { boardMetrics } from "../components/games/word-search-board";
import { WordSearchScreen } from "../components/games/word-search";
import { dealRound, findWord, WORDS, type SearchRound } from "../lib/word-search";

jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));

/** The cells of a dealt word, found by walking the 8 directions from its first letter. */
const pathOf = (round: SearchRound, index: number): [number, number][] => {
  const { word, row, col } = round.words[index]!;
  for (const dRow of [-1, 0, 1]) {
    for (const dCol of [-1, 0, 1]) {
      const cells = [...word].map((_, i): [number, number] => [row + dRow * i, col + dCol * i]);
      if (cells.every(([r, c], i) => round.cells[r]?.[c] === word[i])) return cells;
    }
  }
  throw new Error(`${word} is not on the board`);
};

describe("dealRound", () => {
  it.each(["easy", "mid", "hard"] as const)("%s deals the level's board and word count, every word on the board", (level) => {
    const round = dealRound(level, null, createRng(5))!;
    expect(round.cells).toHaveLength(WORD_SEARCH_LEVELS[level].size);
    expect(round.words).toHaveLength(WORD_SEARCH_LEVELS[level].count);
    round.words.forEach((_, i) => expect(pathOf(round, i)).toHaveLength(round.words[i]!.word.length));
  });
  it("keeps to the chosen topic", () => {
    expect(dealRound("easy", "travel", createRng(2))!.words.every((w) => w.topic === "travel")).toBe(true);
  });
  it("once every word was seen, takes the ones seen longest ago", () => {
    const body = WORDS.filter((w) => w.topic === "body").map((w) => w.word);
    const oldestFirst = [...body].reverse();
    for (let seed = 1; seed <= 20; seed += 1) {
      const dealt = dealRound("easy", "body", createRng(seed), oldestFirst)!.words.map((w) => w.word);
      expect(dealt.sort()).toEqual(oldestFirst.slice(0, 5).sort());
    }
  });
  it("returns null for a topic with too few words", () => {
    expect(dealRound("easy", "nothing", createRng(2))).toBeNull();
  });
});

describe("findWord", () => {
  const round = dealRound("easy", null, createRng(9))!;
  const path = pathOf(round, 0);
  it("accepts a word picked from either end", () => {
    expect(findWord(round, [], path)?.word).toBe(round.words[0]!.word);
    expect(findWord(round, [], [...path].reverse())?.word).toBe(round.words[0]!.word);
  });
  it("does not count a word twice", () => {
    expect(findWord(round, [round.words[0]!.word], path)).toBeNull();
  });
});

describe("WordSearchScreen", () => {
  const round = dealRound("easy", null, createRng(7))!;
  const at = ([row, col]: [number, number]) => {
    const { padding, cell } = boardMetrics(750, round.size);
    return { nativeEvent: { locationX: padding + (col + 0.5) * cell, locationY: padding + (row + 0.5) * cell } };
  };
  const drag = async (from: [number, number], to: [number, number]): Promise<void> => {
    const board = screen.getByTestId("word-search-board");
    await fireEvent(board, "responderGrant", at(from));
    await fireEvent(board, "responderMove", at(to));
    await fireEvent(board, "responderRelease", at(to));
  };
  const start = async (): Promise<void> => {
    await render(<WordSearchScreen seed={7} onExit={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText("Bắt đầu chơi"));
  };

  it("finds a word by dragging across it and reads it out", async () => {
    await start();
    const path = pathOf(round, 0);
    await drag(path[0]!, path.at(-1)!);
    expect(screen.getByText(`1/${round.words.length}`)).toBeTruthy();
    expect(Speech.speak).toHaveBeenCalledWith(round.words[0]!.word, expect.anything());
  });
  it("also finds a word by tapping its two ends", async () => {
    await start();
    const path = pathOf(round, 0);
    await drag(path[0]!, path[0]!);
    await drag(path.at(-1)!, path.at(-1)!);
    expect(screen.getByText(`1/${round.words.length}`)).toBeTruthy();
  });
  it("treats a shaky tap that slides just over the edge of a cell as a tap", async () => {
    await start();
    const path = pathOf(round, 0);
    const { cell } = boardMetrics(750, round.size);
    const shaky = async ([row, col]: [number, number]): Promise<void> => {
      const board = screen.getByTestId("word-search-board");
      const touch = at([row, col]).nativeEvent;
      const edge = { nativeEvent: { ...touch, locationX: touch.locationX + cell * 0.45 } };
      const over = { nativeEvent: { ...touch, locationX: touch.locationX + cell * 0.55 } };
      await fireEvent(board, "responderGrant", edge);
      await fireEvent(board, "responderMove", over);
      await fireEvent(board, "responderRelease", over);
    };
    await shaky(path[0]!);
    await shaky(path.at(-1)!);
    expect(screen.getByText(`1/${round.words.length}`)).toBeTruthy();
  });
  it("lets a screen reader on either platform pick the two ends", async () => {
    await start();
    const path = pathOf(round, 0);
    for (const [row, col] of [path[0]!, path.at(-1)!]) {
      const letter = screen.getByLabelText(`Chữ ${round.cells[row]![col]}, hàng ${row + 1}, cột ${col + 1}`, { includeHiddenElements: true });
      await fireEvent(letter, "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    }
    expect(screen.getByText(`1/${round.words.length}`)).toBeTruthy();
  });
  it("reads out the word to look for on easy", async () => {
    await start();
    const { word, meaningVi } = round.words[0]!;
    expect(screen.getByLabelText(`Nghĩa: ${meaningVi}, từ ${word}`)).toBeTruthy();
  });
  it("shows the result once every word is found", async () => {
    jest.useFakeTimers();
    await start();
    for (let i = 0; i < round.words.length; i += 1) {
      const path = pathOf(round, i);
      await drag(path[0]!, path.at(-1)!);
    }
    await act(async () => { jest.advanceTimersByTime(1500); });
    expect(screen.getByText(`Tìm đủ ${round.words.length} từ`)).toBeTruthy();
    jest.useRealTimers();
  });
});
