"use client";

import { useEffect, useReducer, useRef } from "react";
import { initialMemory, isMemoryDone, memoryReducer } from "../../lib/games/memory-state";
import type { RoundApi } from "./round-runner";

const HIDE_AFTER_MS = 900;

export const MemoryGame = ({ round, finish }: RoundApi) => {
  const cards = round.game === "memory" ? round.cards : [];
  const [state, dispatch] = useReducer(memoryReducer, cards, initialMemory);
  const sent = useRef(false);

  useEffect(() => {
    if (!state.locked) return;
    const timer = window.setTimeout(() => dispatch({ type: "hide" }), HIDE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [state.locked]);

  useEffect(() => {
    if (!isMemoryDone(state) || sent.current) return;
    sent.current = true;
    const timer = window.setTimeout(() => void finish({ moves: state.moves }), 700);
    return () => window.clearTimeout(timer);
  }, [state, finish]);

  return (
    <div>
      <p>Lượt lật: <strong>{state.moves}</strong>. Ghép từ tiếng Anh với nghĩa của nó.</p>
      <div className="gm-grid">
        {state.cards.map((card) => {
          const matched = state.matched.includes(card.wordId);
          const up = matched || state.open.includes(card.cardId);
          const miss = state.locked && state.open.includes(card.cardId);
          return (
            <button
              key={card.cardId}
              type="button"
              className="gm-flip"
              data-up={up}
              data-matched={matched}
              data-miss={miss}
              aria-label={up ? card.text : "Thẻ úp"}
              onClick={() => dispatch({ type: "flip", cardId: card.cardId })}
            >
              <span className="gm-flip-in">
                <span className="gm-face gm-back">?</span>
                <span className="gm-face gm-front">{card.text}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
