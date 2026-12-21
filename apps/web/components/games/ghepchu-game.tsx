"use client";

import { useEffect, useRef, useState } from "react";
import { checkWord } from "../../lib/games/client";
import { clearBoard, filledLetters, initialBoard, isBoardFull, placeTile, removeFromSlot, type GhepChuBoard } from "../../lib/games/ghepchu-state";
import type { RoundApi } from "./round-runner";

type Verdict = "idle" | "right" | "wrong";

export const GhepChuGame = ({ round, finish }: RoundApi) => {
  const puzzles = round.game === "ghepchu" ? round.puzzles : [];
  const [index, setIndex] = useState(0);
  const [board, setBoard] = useState<GhepChuBoard | null>(puzzles[0] ? initialBoard(puzzles[0]) : null);
  const [verdict, setVerdict] = useState<Verdict>("idle");
  const answers = useRef<string[][]>([]);

  useEffect(() => {
    if (!board || !isBoardFull(board) || verdict !== "idle") return;
    const letters = filledLetters(board);
    let live = true;
    void checkWord(round.roundId, index, letters).then(({ correct }) => {
      if (!live) return;
      setVerdict(correct ? "right" : "wrong");
      if (correct) answers.current[index] = letters;
    }).catch(() => live && setVerdict("wrong"));
    return () => {
      live = false;
    };
  }, [board, verdict, index, round.roundId]);

  useEffect(() => {
    if (verdict === "idle" || !board) return;
    const timer = window.setTimeout(() => {
      if (verdict === "wrong") {
        setBoard(clearBoard(board));
        setVerdict("idle");
        return;
      }
      const next = puzzles[index + 1];
      if (next) {
        setIndex(index + 1);
        setBoard(initialBoard(next));
        setVerdict("idle");
      } else {
        void finish({ answers: answers.current });
      }
    }, verdict === "right" ? 900 : 700);
    return () => window.clearTimeout(timer);
  }, [verdict, board, index, puzzles, finish]);

  if (!board) return <p>Không có ván.</p>;
  const { puzzle } = board;
  return (
    <div className="gm" style={{ boxShadow: "none", border: 0, padding: 0, background: "none" }}>
      <p>Từ {index + 1}/{puzzles.length}</p>
      <div className="gm-meaning">{puzzle.meaningVi}</div>
      <div className="gm-slots" data-state={verdict}>
        {puzzle.slots.map((slot, i) => {
          const tile = board.placed[i];
          const letter = slot ?? (tile !== null && tile !== undefined ? puzzle.tiles[tile] : "");
          return (
            <button
              key={i}
              type="button"
              className="gm-slot"
              data-fixed={slot !== null}
              data-empty={letter === ""}
              disabled={slot !== null || verdict !== "idle"}
              aria-label={letter === "" ? `Ô trống ${i + 1}` : `Chữ ${letter}`}
              onClick={() => setBoard(removeFromSlot(board, i))}
            >
              {letter}
            </button>
          );
        })}
      </div>
      <div className="gm-tray">
        {puzzle.tiles.map((letter, t) => (
          <button key={t} type="button" className="gm-tile" disabled={board.placed.includes(t) || verdict !== "idle"} onClick={() => setBoard(placeTile(board, t))}>
            {letter}
          </button>
        ))}
      </div>
    </div>
  );
};
