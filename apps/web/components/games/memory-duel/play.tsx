"use client";

import { MEMORY_DUEL_RULES as RULES, secondsLeft, type MemoryDuelView } from "@ielts/shared";
import { useEffect, useState, type CSSProperties } from "react";
import { avatarText, roomSeats } from "../../../lib/games/duel-client";
import { playSound, preloadSounds } from "../../../lib/sound";
import { LostOverlay } from "../duel/lost-overlay";
import type { DuelMatchProps } from "../duel/types";
import { useNow } from "../duel/use-now";
import { MemoryBack, MemoryBoard } from "../memory-board";
import { LOST_NOTE, cardLabel, faceOf, faceUpKey, helpText, memoryAckText, turnText, turnedText } from "./text";

const HURRY_SECONDS = 5;
const CARD_COUNT = RULES.pairs * 2;
/** As long as the flip in memory.css takes. */
const FLIP_MS = 350;

type Card = NonNullable<MemoryDuelView["match"]>["cards"][number];
/** What is drawn during the countdown, when the server has sent no cards yet. */
const BACKS: Card[] = Array.from({ length: CARD_COUNT }, (_, position) => ({ position, state: "down" }));

/** The front of a card. It keeps its words while the card turns back down, then drops them from the page. */
const Front = ({ face }: { face: ReturnType<typeof faceOf> }) => {
  const [kept, setKept] = useState(face);
  if (face && (kept?.text !== face.text || kept.side !== face.side)) setKept(face);
  const down = face === null;
  useEffect(() => {
    if (!down) return;
    const timer = setTimeout(() => setKept(null), FLIP_MS);
    return () => clearTimeout(timer);
  }, [down]);
  const shown = face ?? kept;
  return <span className={`mm-face mm-front mm-${shown?.side ?? "word"}`} lang={shown?.side === "meaning" ? "vi" : "en"}>{shown?.text}</span>;
};

/** The shared board of a running match. Keyed by match, so nothing carries over to a rematch. */
export const Play = ({ view, session, clockOffset, online, onAskLeave, dialog }: DuelMatchProps<MemoryDuelView>) => {
  const now = useNow();
  const match = view.match!;
  const { turn, turnSeat, phase } = match;
  const { me, other } = roomSeats(view);
  const name = other?.nickname ?? "Bạn kia";
  const cards = match.cards.length ? match.cards : BACKS;

  /** A new turn for the same seat, straight after the last one, means a pair was just taken. */
  const [seen, setSeen] = useState({ turn, turnSeat, hit: false });
  if (seen.turn !== turn) setSeen({ turn, turnSeat, hit: turn === seen.turn + 1 && turnSeat === seen.turnSeat });

  /** Positions asked for in this turn that may not have come back face up yet. */
  const [pending, setPending] = useState<{ turn: number; positions: number[] }>({ turn, positions: [] });
  const [problem, setProblem] = useState<{ turn: number; text: string } | null>(null);
  /** What turned face up in the latest change of the board; nothing for what was already up on arrival. */
  const faceUp = faceUpKey(cards);
  const [turned, setTurned] = useState({ faceUp, text: "" });
  if (turned.faceUp !== faceUp) setTurned({ faceUp, text: turnedText(cards, turned.faceUp) });

  const mine = turnSeat === view.you;
  // `now` can be older than the deadline that just arrived, until the next tick.
  const left = secondsLeft(match.deadlineAt, clockOffset, Math.max(now, Date.now()));
  const takenCards = cards.filter((card) => card.state === "taken").length;
  const boardDone = takenCards === CARD_COUNT;
  const asked = pending.turn === turn ? pending.positions.filter((position) => cards[position]?.state === "down") : [];
  const showing = cards.filter((card) => card.state === "up").length + asked.length;
  const myMove = online && mine && phase === "turn" && !boardDone && left > 0;
  const canFlip = (card: Card): boolean => myMove && card.state === "down" && !asked.includes(card.position) && showing < 2;

  useEffect(() => preloadSounds(["tap"]), []);

  const flip = async (position: number): Promise<void> => {
    playSound("tap");
    setProblem(null);
    setPending((was) => ({ turn, positions: [...(was.turn === turn ? was.positions : []), position] }));
    // The key carries the turn: the same card in a later turn is a new move.
    const reply = await session.move("duel:flip", `${turn}:${position}`, { turn, position });
    const text = memoryAckText(reply);
    if (text === null) return;
    setPending((was) => ({ ...was, positions: was.positions.filter((other) => other !== position) }));
    setProblem({ turn, text });
  };

  return (
    <div className="gc gc-play gcm-play">
      <div className="gc-column">
        <div className="gc-hud">
          <button type="button" className="gc-pill gc-close" onClick={onAskLeave} aria-label="Rời trận">✕</button>
          <span className="gcm-chip gc-grow">Còn {RULES.pairs - takenCards / 2} cặp</span>
          <span className="gcm-chip gcm-time" data-hurry={phase === "turn" && left <= HURRY_SECONDS} role="timer" aria-label={phase === "show" ? "Đồng hồ tạm dừng" : `Còn ${left} giây`}>
            {phase === "show" ? "⏸" : `⏱ ${left}s`}
          </span>
        </div>
        {!online && <p className="gc-notice" role="alert">Mất kết nối. Đang nối lại… Đồng hồ vẫn chạy.</p>}
        <LostOverlay view={view} clockOffset={clockOffset} note={LOST_NOTE} />
        <div className="gcm-scores" role="img" aria-label={`Số cặp: bạn ${me?.score ?? 0}, ${name} ${other?.score ?? 0}`}>
          <span className="gcm-side" data-turn={mine}><span className="gcd-avatar" data-me="true">B</span>Bạn</span>
          <b>{me?.score ?? 0} : {other?.score ?? 0}</b>
          <span className="gcm-side gcm-other" data-turn={!mine}><span className="gcm-name">{name}</span><span className="gcd-avatar" data-me="false">{avatarText(name)}</span></span>
        </div>
        {/* Its own live region: polite ones are read one after another, so neither replaces the other. */}
        <p className="gcm-sr" aria-live="polite">{turned.text}</p>
        <p className="gcm-turn" data-mine={mine} aria-live="polite">{turnText({ mine, name, phase, hit: seen.hit, timeUp: left === 0, boardDone })}</p>
        <div className="mm-stage">
          <MemoryBoard
            style={match.style}
            cards={cards}
            cols={RULES.cols}
            renderCard={(card) => {
              const face = faceOf(card);
              const owner = card.state === "taken" ? (card.takenBy === view.you ? "me" : "them") : undefined;
              return (
                <div key={card.position} className="mm-cell" style={{ "--i": card.position } as CSSProperties}>
                  {/* aria-disabled, not disabled: the keyboard focus stays on the card between turns. */}
                  <button type="button" className="mm-card" data-up={face !== null} data-owner={owner} aria-disabled={!canFlip(card)} aria-label={cardLabel(card, view.you, name)} onClick={() => canFlip(card) && void flip(card.position)}>
                    <span className="mm-in">
                      <MemoryBack style={match.style} />
                      <Front face={face} />
                    </span>
                    {owner && <span className="gcm-owner" aria-hidden="true">{owner === "me" ? "Bạn" : "Bạn kia"}</span>}
                  </button>
                </div>
              );
            }}
          />
        </div>
        {problem && turn - problem.turn <= 1 ? <p className="gcm-help gc-notice" role="alert">{problem.text}</p> : <p className="gcm-help">{helpText(mine, name)}</p>}
      </div>
      {dialog}
    </div>
  );
};
