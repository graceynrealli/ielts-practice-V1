"use client";

import { clueFor, wordSearchStars, type SoundEvent, type WordSearchRound } from "@ielts/shared";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { formatClock, initialSearch, isComplete, selectLine, spell, takeHint, type Cell } from "../../lib/games/wordsearch-state";
import { playSound, preloadSounds } from "../../lib/sound";
import { speak } from "../../lib/speak";
import { Mascot } from "../practice/mascot";
import type { RoundApi } from "./round-runner";
import { useWordSearchBoard, WordSearchBoard } from "./wordsearch-board";
import { WordSearchResult } from "./wordsearch-screens";
import "./wordsearch.css";

/** Lets the last word light up before the result is sent. */
const FINISH_AFTER_MS = 1400;
const HOP_STEP_MS = 45;
const FOUND_COLORS = 8;
const SOUNDS: readonly SoundEvent[] = ["tap", "correct", "wrong", "levelPass", "perfect"];
const EMPTY: WordSearchRound = { level: "easy", size: 0, cells: [], words: [], entries: [] };

type Note = { kind: "idle" } | { kind: "found"; word: string } | { kind: "miss"; text: string } | { kind: "hint"; word: string };

export const WordSearchGame = ({ round, finish, onExit }: RoundApi & { onExit: () => void }) => {
  const grid = round.game === "wordsearch" ? round.grid : EMPTY;
  const [search, setSearch] = useState(initialSearch);
  const [note, setNote] = useState<Note>({ kind: "idle" });
  const [seconds, setSeconds] = useState(0);
  const sent = useRef(false);
  const done = isComplete(search, grid);

  useEffect(() => preloadSounds(SOUNDS), []);

  useEffect(() => {
    if (done) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [done]);

  // Read when the result is drawn, so the timer below does not restart.
  const summary = useRef({ search, seconds });
  summary.current = { search, seconds };

  useEffect(() => {
    if (!done || sent.current) return;
    const timer = window.setTimeout(() => {
      sent.current = true;
      const end = summary.current;
      playSound(wordSearchStars(end.search.helped.length) === 3 ? "perfect" : "levelPass");
      void finish({ foundWords: end.search.found.map((f) => f.word) }, (result, onAgain) => (
        <WordSearchResult level={grid.level} entries={grid.entries} helped={end.search.helped} seconds={end.seconds} result={result} onAgain={onAgain} onExit={onExit} />
      ));
    }, FINISH_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [done, finish, grid, onExit]);

  const submit = (from: Cell, to: Cell): void => {
    const picked = selectLine(search, grid, from, to);
    if (picked.outcome === "none") return;
    if (picked.outcome === "miss") {
      setNote({ kind: "miss", text: picked.text });
      playSound("wrong");
      return;
    }
    const word = picked.word as string;
    setNote({ kind: "found", word });
    speak(word);
    if (picked.outcome === "again") return;
    setSearch(picked.state);
    board.stopAnimations();
    picked.cells.forEach((cell, i) => board.animate(cell, "ws-hop", i * HOP_STEP_MS));
    playSound("correct");
  };

  const board = useWordSearchBoard({ size: grid.size, disabled: done, onSelect: submit });

  const askHint = (): void => {
    const { state, entry } = takeHint(search, grid);
    if (!entry) return;
    setSearch(state);
    board.animate([entry.row, entry.col], "ws-hint");
    setNote({ kind: "hint", word: entry.word });
    playSound("tap");
  };

  const { preview } = board;
  const lines = search.found.map((f, i) => ({ from: f.from, to: f.to, color: `var(--c${i % FOUND_COLORS})` }));

  const entryOf = (word: string) => grid.entries.find((e) => e.word === word);

  const strip = () => {
    if (preview) return <span className="ws-live" lang="en">{spell(grid.cells, preview)}</span>;
    const entry = note.kind === "found" || note.kind === "hint" ? entryOf(note.word) : undefined;
    if (note.kind === "miss") return <b>{`“${note.text}” không có trong danh sách. Thử lại nhé.`}</b>;
    if (note.kind === "hint" && entry) {
      return <div><b>{`Tìm chữ “${entry.word.charAt(0).toUpperCase()}” đang nhấp nháy`}</b><small>Từ có nghĩa: {entry.meaningVi}</small></div>;
    }
    return (
      <>
        <Mascot mood={entry ? "cheer" : "happy"} size={52} />
        {entry ? (
          <div><b lang="en">{entry.word}</b> · {entry.meaningVi}<small lang="en">{entry.exampleEn}</small></div>
        ) : (
          <div><b>Kéo ngón tay qua các chữ cái</b><small>hoặc chạm chữ đầu rồi chạm chữ cuối</small></div>
        )}
      </>
    );
  };

  /** Spoken in place of the blanks, which a screen reader cannot read usefully. */
  const clueLabel = (word: string): string => {
    const extra = grid.level === "easy" ? `, từ ${word}` : grid.level === "mid" ? `, chữ đầu ${word.charAt(0)}` : "";
    return `Nghĩa: ${entryOf(word)?.meaningVi ?? ""}, ${word.length} chữ cái${extra}`;
  };

  const total = grid.words.length;
  return (
    <div className="ws">
      <div className="ws-top">
        <button type="button" className="ws-icon" aria-label="Thoát ván" onClick={onExit}>✕</button>
        <div className="ws-bar" role="progressbar" aria-label="Từ đã tìm" aria-valuemin={0} aria-valuemax={total} aria-valuenow={search.found.length}>
          <i style={{ transform: `scaleX(${total ? search.found.length / total : 0})` }} />
        </div>
        <span className="ws-num">{search.found.length}/{total}</span>
        <span className="ws-num" role="timer">{formatClock(seconds)}</span>
      </div>
      <div className="ws-strip" aria-live="polite">{strip()}</div>
      <WordSearchBoard board={board} cells={grid.cells} lines={lines} />
      <ul className="ws-clues">
        {grid.entries.map((e) => {
          const at = search.found.findIndex((f) => f.word === e.word);
          const got = at >= 0;
          return (
            <li key={e.word}>
              <button
                type="button"
                className={got ? "ws-clue ws-got" : "ws-clue"}
                style={got ? ({ "--c": `var(--c${at % FOUND_COLORS})` } as CSSProperties) : undefined}
                aria-label={got ? `Đã tìm thấy ${e.word}, nghe phát âm` : clueLabel(e.word)}
                onClick={() => {
                  if (!got) return;
                  setNote({ kind: "found", word: e.word });
                  speak(e.word, true);
                }}
              >
                <span className="ws-vi">{e.meaningVi}</span>
                <span className="ws-en">{got ? `${e.word} 🔊` : clueFor(grid.level, e.word)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="ws-tools">
        <button type="button" onClick={askHint}>💡 Gợi ý một từ</button>
      </div>
    </div>
  );
};
