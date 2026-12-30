import { ghepChuDuelRules } from "../ghepchu/duel/rules";
import { memoryDuelRules } from "../memory/duel/rules";
import { wordSearchDuelRules } from "../wordsearch/duel/rules";
import type { BaseRoomView } from "./api";
import type { DuelGame } from "./config";
import { applyDuelRoom, nextRoomDeadlineOf, type DuelRoomAction } from "./engine";
import type { DuelGameRules, DuelXp } from "./rules";
import { gameOf, type DuelRoomState, type Seat } from "./state";
import { baseViewFor } from "./view";

/** The rules of each game; a room is always run by those of its own. */
export const DUEL_GAME_RULES: Record<DuelGame, DuelGameRules> = {
  ghepchu: ghepChuDuelRules,
  memory: memoryDuelRules,
  wordsearch: wordSearchDuelRules,
};

export const duelRulesOf = (room: { game?: DuelGame }): DuelGameRules => DUEL_GAME_RULES[gameOf(room)];

export const applyRoomAction = (room: DuelRoomState, action: DuelRoomAction, now: number) => applyDuelRoom(duelRulesOf(room), room, action, now);

export const nextRoomDeadline = (room: DuelRoomState): number | null => nextRoomDeadlineOf(duelRulesOf(room), room);

export const roomViewFor = (room: DuelRoomState, seat: Seat, now: number, xp?: DuelXp): BaseRoomView => baseViewFor(duelRulesOf(room), room, seat, now, xp);
