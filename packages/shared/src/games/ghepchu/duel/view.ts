import type { DuelXp } from "../../duel/rules";
import type { Seat } from "../../duel/state";
import { baseViewFor } from "../../duel/view";
import type { DuelView } from "./api";
import { ghepChuDuelRules } from "./rules";
import type { DuelRoom } from "./state";

export type { DuelXp } from "../../duel/rules";

/** What one player may see. The server sends nothing else about a room. */
export const viewFor = (room: DuelRoom, seat: Seat, now: number, xp?: DuelXp): DuelView => baseViewFor(ghepChuDuelRules, room, seat, now, xp) as DuelView;
