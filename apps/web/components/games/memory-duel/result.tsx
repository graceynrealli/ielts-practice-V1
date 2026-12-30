"use client";

import type { MemoryDuelView } from "@ielts/shared";
import { roomSeats } from "../../../lib/games/duel-client";
import { ResultShell } from "../duel/result-shell";
import type { DuelMatchProps } from "../duel/types";

/** The Lật thẻ result: the frame's, with all 8 pairs and who took each. */
export const Result = (props: DuelMatchProps<MemoryDuelView>) => {
  const { view } = props;
  const result = view.match!.result!;
  const name = roomSeats(view).other?.nickname ?? "Bạn kia";

  return (
    <ResultShell {...props}>
      {result.pairs.length > 0 && (
        <ul className="gcd-card gcm-pairs" aria-label="Các cặp trong trận">
          {result.pairs.map((pair) => (
            <li key={pair.word}>
              <span><b lang="en">{pair.word}</b> <small>{pair.meaningVi}</small></span>
              <span className="gcm-who" data-owner={pair.takenBy === null ? "none" : pair.takenBy === view.you ? "me" : "them"}>
                {pair.takenBy === null ? "Chưa ai lấy" : pair.takenBy === view.you ? "Bạn" : name}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ResultShell>
  );
};
