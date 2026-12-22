"use client";

import { useEffect, useState } from "react";
import { checkWord, GameApiError } from "../../lib/games/client";
import { loadSavedRound, saveAnswers, tabStorage } from "../../lib/games/ghepchu-save";
import { clearBoard, filledLetters, initialBoard, isBoardFull, placeTile, removeFromSlot, type GhepChuBoard } from "../../lib/games/ghepchu-state";
import type { RoundApi } from "./round-runner";

type Verdict = "idle" | "right" | "wrong" | "offline";

const RIGHT_PAUSE_MS = 900;
const WRONG_PAUSE_MS = 700;

const STATUS_TEXT: Record<Verdict, string> = {
  idle: "",
  right: "Đúng rồi!",
  wrong: "Chưa đúng, thử lại nhé.",
  offline: "Không kiểm tra được. Xem lại mạng rồi thử lại.",
};

/** Words already finished before a reload, so the learner carries on from the next one. */
const restoredAnswers = (roundId: string): string[][] => {
  const saved = loadSavedRound(tabStorage(), Date.now());
  return saved?.round.roundId === roundId ? saved.answers : [];
};

export const GhepChuGame = ({ round, finish, restart }: RoundApi) => {
  const puzzles = round.game === "ghepchu" ? round.puzzles : [];
  const [answers, setAnswers] = useState<string[][]>(() => restoredAnswers(round.roundId));
  const index = answers.length;
  const [board, setBoard] = useState<GhepChuBoard | null>(() => {
    const first = puzzles[index];
    return first ? initialBoard(first) : null;
  });
  const [verdict, setVerdict] = useState<Verdict>("idle");
  const done = puzzles.length > 0 && index >= puzzles.length;

  /** Records the word just finished (no letters when skipped) and shows the next one. */
  const advance = (letters: string[]): void => {
    const next = [...answers, letters];
    saveAnswers(tabStorage(), round.roundId, next, Date.now());
    const puzzle = puzzles[next.length];
    setAnswers(next);
    setBoard(puzzle ? initialBoard(puzzle) : null);
    setVerdict("idle");
  };

  useEffect(() => {
    if (done) void finish({ answers });
  }, [done, answers, finish]);

  useEffect(() => {
    if (!board || !isBoardFull(board) || verdict !== "idle") return;
    let live = true;
    void checkWord(round.roundId, index, filledLetters(board))
      .then(({ correct }) => {
        if (live) setVerdict(correct ? "right" : "wrong");
      })
      .catch((error: unknown) => {
        if (!live) return;
        // The kept round is unknown to the server (for example another account): deal a new one.
        if (error instanceof GameApiError && error.status === 404) restart();
        else setVerdict("offline");
      });
    return () => {
      live = false;
    };
  }, [board, verdict, index, round.roundId, restart]);

  useEffect(() => {
    if (!board || (verdict !== "right" && verdict !== "wrong")) return;
    const timer = window.setTimeout(() => {
      if (verdict === "right") {
        advance(filledLetters(board));
        return;
      }
      setBoard(clearBoard(board));
      setVerdict("idle");
    }, verdict === "right" ? RIGHT_PAUSE_MS : WRONG_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [verdict, board]);

  if (done) return <p>Đang gửi kết quả…</p>;
  if (!board) return <p>Không có ván.</p>;
  const { puzzle } = board;
  const busy = verdict === "right" || verdict === "wrong";
  return (
    <div className="gm" style={{ boxShadow: "none", border: 0, padding: 0, background: "none" }}>
      <p>Từ {index + 1}/{puzzles.length}</p>
      <div className="gm-bar gm-progress" role="progressbar" aria-valuemin={0} aria-valuemax={puzzles.length} aria-valuenow={index} aria-label="Số từ đã qua">
        <span style={{ transform: `scaleX(${index / puzzles.length})` }} />
      </div>
      <div className="gm-meaning">{puzzle.meaningVi}</div>
      <div className="gm-slots" data-state={verdict}>
        {puzzle.slots.map((slot, i) => {
          const tile = board.placed[i];
          const letter = slot ?? (tile !== null && tile !== undefined ? puzzle.tiles[tile] : "");
          return (
            <button
              key={`${index}-${i}`}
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
      <p className="gm-status">{STATUS_TEXT[verdict]}</p>
      <div className="gm-tray">
        {puzzle.tiles.map((letter, t) => (
          <button key={`${index}-${t}`} type="button" className="gm-tile" disabled={board.placed.includes(t) || verdict !== "idle"} onClick={() => setBoard(placeTile(board, t))}>
            {letter}
          </button>
        ))}
      </div>
      <div className="gm-actions">
        {verdict === "offline" && <button type="button" className="gm-btn" onClick={() => setVerdict("idle")}>Kiểm tra lại</button>}
        <button type="button" className="gm-skip" disabled={busy} onClick={() => advance([])}>Bỏ qua từ này (không được XP)</button>
      </div>
    </div>
  );
};
