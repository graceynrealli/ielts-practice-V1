import { MEMORY_CELL_RATIO, type MemoryCard, type MemoryStyle } from "@ielts/shared";
import type { CSSProperties, ReactNode } from "react";
import { Mascot } from "../practice/mascot";
import "./memory.css";

/** What is drawn on a face-down card. */
export const MemoryBack = ({ style }: { style: MemoryStyle }) => (
  <span className="mm-face mm-back" aria-hidden="true">
    {style === "cards" || style === "table" ? (
      <Mascot mood="happy" size={44} />
    ) : (
      <svg viewBox="0 0 40 40">
        <path d="M20 34V20" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="M20 21C18 12 11 9 4 10c1 8 8 13 16 11zM20 21c2-11 9-15 17-13-1 9-8 15-17 13z" fill="#fff" />
      </svg>
    )}
  </span>
);

/** Lays the cards out in the chosen style; rows matter only for the honeycomb. */
export const MemoryBoard = ({ style, cards, cols, renderCard }: { style: MemoryStyle; cards: readonly MemoryCard[]; cols: number; renderCard: (card: MemoryCard, index: number) => ReactNode }) => {
  const rows = Array.from({ length: Math.ceil(cards.length / cols) }, (_, r) => cards.slice(r * cols, (r + 1) * cols));
  return (
    <div className="mm-board" data-style={style} data-cols={cols} style={{ "--cols": cols, "--rows": rows.length, "--ratio": MEMORY_CELL_RATIO[style] } as CSSProperties}>
      {rows.map((row, r) => (
        <div key={r} className="mm-row">
          {row.map((card, c) => renderCard(card, r * cols + c))}
        </div>
      ))}
    </div>
  );
};
