"use client";

import { secondsLeft, type DuelView } from "@ielts/shared";
import { useEffect } from "react";
import { roomSeats } from "../../../../lib/games/duel-client";
import { builtWord, secondsText } from "../../../../lib/games/duel-match";
import { speak } from "../../../../lib/speak";
import { useNow } from "../../duel/use-now";

type Match = NonNullable<DuelView["match"]>;

/** The end of one word (mock screen 6): the answer, what both built and how long it took. */
export const Reveal = ({ view, clockOffset }: { view: DuelView; clockOffset: number }) => {
  const now = useNow();
  const { reveal, puzzle, deadlineAt, roundIndex, total } = view.match as Match;
  // Said aloud once, as in the single-player game; this respects the sound setting.
  const word = reveal?.word;
  useEffect(() => {
    if (word) speak(word);
  }, [word]);
  if (!reveal || !puzzle) return null;
  const { me, other } = roomSeats(view);
  const rows = [me, other].flatMap((player) => {
    const answer = player && reveal.answers.find((a) => a.seat === player.seat);
    return player && answer ? [{ answer, name: player.seat === view.you ? "Bạn" : player.nickname }] : [];
  });

  return (
    <>
      <div className="gc-answer">
        <div><p>Đáp án</p><b>{reveal.word}</b></div>
        <button type="button" onClick={() => speak(reveal.word, true)} aria-label="Nghe từ này">🔊</button>
      </div>
      <ul className="gcd-answers">
        {rows.map(({ answer, name }) => (
          <li key={answer.seat} data-correct={answer.correct}>
            <span className="gcd-who">{name}</span>
            <span className="gcd-built">{answer.letters ? builtWord(puzzle.slots, answer.letters).join("") : "Không nộp"}</span>
            <span className="gcd-mark">
              {answer.correct ? "✓ Đúng" : "✕ Sai"}
              {answer.ms !== null && <small>{secondsText(answer.ms)}</small>}
            </span>
          </li>
        ))}
      </ul>
      <p className="gc-msg">{roundIndex + 1 < total ? "Từ tiếp theo" : "Xem kết quả"} sau {secondsLeft(deadlineAt, clockOffset, now)} giây</p>
    </>
  );
};
