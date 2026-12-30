import { DUEL_GAMES, type DuelGame } from "@ielts/shared";

import { ghepChuDuelUi } from "../ghepchu/duel";
import { memoryDuelUi } from "../memory-duel";
import { wordSearchDuelUi } from "../wordsearch-duel";
import type { DuelGameUi } from "./types";

/** A game is filled in by giving its folder a package; nothing here changes. */
export const DUEL_UIS: Record<DuelGame, DuelGameUi | null> = { ghepchu: ghepChuDuelUi, memory: memoryDuelUi, wordsearch: wordSearchDuelUi };

export const showableGames = (uis: Record<DuelGame, unknown>): DuelGame[] => DUEL_GAMES.filter((game) => uis[game] !== null);

/** What this build tells the server it can show. */
export const SHOWABLE_GAMES = showableGames(DUEL_UIS);
