"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cellsBetween, wordAt, type Cell } from "../../lib/games/wordsearch-state";
import type { RoundApi } from "./round-runner";

/** Two taps (start, end) pick a straight line; dragging a finger works too through pointer events. */
export const WordSearchGame = ({ round, finish }: RoundApi) => {
  const grid = round.game === "wordsearch" ? round.grid : { size: 0, cells: [], words: [] };
  const [start, setStart] = useState<Cell | null>(null);
  const [found, setFound] = useState<string[]>([]);
  const [foundCells, setFoundCells] = useState<Set<string>>(new Set());
  const sent = useRef(false);
  const key = (c: Cell): string => `${c[0]},${c[1]}`;

  const tap = (cell: Cell): void => {
    if (!start) return setStart(cell);
    const word = wordAt(grid, start, cell);
    if (word && !found.includes(word)) {
      setFound([...found, word]);
      setFoundCells(new Set([...foundCells, ...cellsBetween(start, cell).map(key)]));
    }
    setStart(null);
  };

  const allFound = useMemo(() => grid.words.length > 0 && found.length === grid.words.length, [grid.words.length, found.length]);
  useEffect(() => {
    if (!allFound || sent.current) return;
    sent.current = true;
    const timer = window.setTimeout(() => void finish({ foundWords: found }), 800);
    return () => window.clearTimeout(timer);
  }, [allFound, found, finish]);

  return (
    <div className="gm" style={{ boxShadow: "none", border: 0, padding: 0, background: "none" }}>
      <p>Chạm chữ đầu rồi chạm chữ cuối của từ. Từ có thể nằm ngang, dọc, chéo hoặc đảo ngược.</p>
      <div className="gm-ws" role="grid" aria-label="Bảng chữ cái">
        {grid.cells.map((row, r) => (
          <div className="gm-ws-row" role="row" key={r}>
            {row.map((letter, c) => (
              <button
                key={c}
                type="button"
                role="gridcell"
                className="gm-ws-cell"
                data-on={start !== null && start[0] === r && start[1] === c}
                data-found={foundCells.has(key([r, c]))}
                onClick={() => tap([r, c])}
              >
                {letter}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="gm-words">
        {grid.words.map((w) => (
          <span key={w} className="gm-word" data-found={found.includes(w)}>{w}</span>
        ))}
      </div>
    </div>
  );
};
