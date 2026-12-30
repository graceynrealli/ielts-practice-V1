import { DUEL_RULES } from "./config";
import type { BaseRoomView } from "./api";
import type { DuelGameRules, DuelXp } from "./rules";
import { isoTime } from "./time";
import { SEATS, gameOf, type BaseMatch, type DuelRoomState, type Seat } from "./state";

const playersView = <M extends BaseMatch>(rules: DuelGameRules<M, unknown, unknown>, room: DuelRoomState<M>) =>
  SEATS.flatMap((seat) => {
    const here = room.players[seat];
    const match = room.match;
    const nickname = here?.nickname ?? match?.players[seat].nickname;
    if (nickname === undefined) return [];
    return [{
      seat,
      nickname,
      owner: room.ownerSeat === seat,
      ready: here?.ready ?? false,
      connected: here?.connected ?? false,
      graceEndsAt: here && !here.connected && here.disconnectedAt !== null ? isoTime(here.disconnectedAt + DUEL_RULES.graceMs) : null,
      score: match ? rules.scoreOf(match, seat) : 0,
      ...rules.playerExtras?.(match, seat),
    }];
  });

/** What one player may see. The server sends nothing else about a room. */
export const baseViewFor = <M extends BaseMatch>(rules: DuelGameRules<M, unknown, unknown>, room: DuelRoomState<M>, seat: Seat, now: number, xp?: DuelXp): BaseRoomView => ({
  game: gameOf(room),
  version: room.version,
  serverNow: isoTime(now),
  you: seat,
  roomId: room.roomId,
  code: room.code,
  roomStatus: room.status,
  settings: room.settings,
  players: playersView(rules, room),
  match: room.match ? rules.view(room.match, seat, xp) : null,
});
