"use client";

import type { WordSearchDuelView } from "@ielts/shared";
import { roomSeats } from "../../../lib/games/duel-client";
import { speak } from "../../../lib/speak";
import { ResultShell } from "../duel/result-shell";
import type { DuelMatchProps } from "../duel/types";
import { sideOf, UNCLAIMED_COLOR, type MatchState } from "./claims";

const TIE_DETAIL = "Bằng số từ, người đạt trước thắng.";

type Words = NonNullable<MatchState["result"]>["words"];

/** The board with every word on it, also the ones nobody found. */
const Positions = ({ cells, words, you }: { cells: string[][]; words: Words; you: number }) => (
  <svg className="wsd-positions" role="img" aria-label="Vị trí các từ trên bảng" viewBox={`0 0 ${cells.length} ${cells.length}`}>
    {words.map(({ word, start, end, takenBy }) => (
      <line key={word} x1={start[1] + 0.5} y1={start[0] + 0.5} x2={end[1] + 0.5} y2={end[0] + 0.5} stroke={takenBy === null ? UNCLAIMED_COLOR : sideOf(takenBy, you).color} strokeWidth=".82" strokeLinecap="round" />
    ))}
    {cells.map((row, r) => row.map((letter, c) => <text key={`${r},${c}`} x={c + 0.5} y={r + 0.5}>{letter.toUpperCase()}</text>))}
  </svg>
);

/** The frame's result, with every word, who took it and where it was. */
export const Result = (props: DuelMatchProps<WordSearchDuelView>) => {
  const { view } = props;
  const match = view.match as MatchState;
  const { words } = match.result!;
  const name = roomSeats(view).other?.nickname ?? "Bạn kia";

  return (
    <ResultShell {...props} session={props.session} tieDetail={TIE_DETAIL}>
      {words.length > 0 && (
        <>
          {match.cells.length > 0 && <Positions cells={match.cells} words={words} you={view.you} />}
          <ul className="gc-list wsd-words" aria-label="Các từ trong trận">
            {words.map(({ word, meaningVi, takenBy }) => {
              const side = takenBy === null ? null : sideOf(takenBy, view.you);
              return (
                <li key={word}>
                  <span>
                    <b lang="en">{word}</b>
                    <small>{meaningVi}</small>
                    <small className="wsd-owner" style={{ background: side?.color ?? UNCLAIMED_COLOR }}>
                      {side ? `${side.mark} ${takenBy === view.you ? "Bạn" : name}` : "Chưa ai lấy"}
                    </small>
                  </span>
                  <button type="button" onClick={() => speak(word, true)} aria-label={`Nghe ${word}`}>🔊</button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </ResultShell>
  );
};
