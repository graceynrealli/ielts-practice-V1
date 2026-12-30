import { applyDuelRoom, createGameRoom, nextRoomDeadlineOf, type DuelRoomAction } from "../../duel/engine";
import type { DuelAck } from "../../duel/rules";
import type { Seat } from "../../duel/state";
import type { GhepChuPuzzle } from "../puzzle";
import { ghepChuDuelRules, type GhepChuAction } from "./rules";
import type { DuelMatch, DuelRoom, DuelSettings } from "./state";

export { seatOf } from "../../duel/engine";
export type { DuelAck, DuelErrorCode } from "../../duel/rules";

/** The frame's actions with Ghép chữ's own moves and deal spelled out. */
export type DuelAction =
  | Exclude<DuelRoomAction, { type: "start" | "act" }>
  | { type: "start"; seat: Seat; matchId: string; puzzles: GhepChuPuzzle[] }
  | (GhepChuAction & { seat: Seat });

export const createDuelRoom = (input: DuelSettings & { roomId: string; code: string; userId: string; nickname: string }, now: number): DuelRoom => {
  const { topic, size, ...rest } = input;
  return createGameRoom<DuelMatch, DuelSettings>({ ...rest, game: "ghepchu", settings: { topic, size } }, now);
};

const toRoomAction = (action: DuelAction): DuelRoomAction => {
  if (action.type === "start") return { type: "start", seat: action.seat, matchId: action.matchId, deal: action.puzzles };
  if (action.type === "submit" || action.type === "hint") return { type: "act", seat: action.seat, action };
  return action;
};

/** The only way a room changes. Returns a new room; `version` rises only when something did change. */
export const applyDuel = (before: DuelRoom, action: DuelAction, now: number): { room: DuelRoom; ack: DuelAck; changed: boolean } =>
  applyDuelRoom(ghepChuDuelRules, before, toRoomAction(action), now);

/** The next moment `tick` has something to do, or null. */
export const nextDeadline = (room: DuelRoom): number | null => nextRoomDeadlineOf(ghepChuDuelRules, room);
