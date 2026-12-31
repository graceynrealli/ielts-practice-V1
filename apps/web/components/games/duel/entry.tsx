"use client";

import { GAME_START_TEXT, type DuelGame } from "@ielts/shared";
import { useEffect, useState } from "react";
import { getDuelGames } from "../../../lib/games/duel-client";
import { DUEL_INFO } from "./info";
import { DUEL_UIS } from "./registry";
import "./duel.css";
import { AppLink } from "../../app-link";

const EntryLink = ({ game }: { game: DuelGame }) => {
  const [on, setOn] = useState(false);

  useEffect(() => {
    // No entry while it cannot be asked: the duel page itself retries.
    void getDuelGames().then((games) => setOn(games[game]), () => undefined);
  }, [game]);

  return on ? <AppLink className="gc-duel" href={DUEL_INFO[game].path}>{GAME_START_TEXT.duel}</AppLink> : null;
};

/** The way into a game's duel: there while its switch is on and this build has its screens. */
export const DuelEntry = ({ game }: { game: DuelGame }) => (DUEL_UIS[game] ? <EntryLink game={game} /> : null);
