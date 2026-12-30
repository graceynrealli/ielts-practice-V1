"use client";

import type { DuelView } from "@ielts/shared";
import { TIE_DETAIL } from "../../../../lib/games/duel-match";
import { speak } from "../../../../lib/speak";
import { ResultShell } from "../../duel/result-shell";
import type { DuelMatchProps } from "../../duel/types";

/** The Ghép chữ result: the frame's, with every word and who got it. */
export const Result = (props: DuelMatchProps<DuelView>) => {
  const { view } = props;
  const result = view.match!.result!;
  const otherSeat = view.you === 0 ? 1 : 0;

  return (
    <ResultShell {...props} session={props.session} tieDetail={TIE_DETAIL}>
      {result.words.length > 0 && (
        <ul className="gc-list" aria-label="Các từ trong trận">
          {result.words.map((word, i) => (
            <li key={i}>
              <span>
                {word.word}
                <small>{word.meaningVi}</small>
                <small>
                  <span className="gcd-tick" data-on={word.correct[view.you]}>Bạn {word.correct[view.you] ? "✓" : "✕"}</span>
                  <span className="gcd-tick" data-on={word.correct[otherSeat]}>Bạn kia {word.correct[otherSeat] ? "✓" : "✕"}</span>
                </small>
              </span>
              <button type="button" onClick={() => speak(word.word, true)} aria-label={`Nghe ${word.word}`}>🔊</button>
            </li>
          ))}
        </ul>
      )}
    </ResultShell>
  );
};
