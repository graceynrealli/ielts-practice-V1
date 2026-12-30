import type { DuelDealer } from "./types";

/** Stub until FEAT-030 T1: no room of this game can be opened meanwhile, even with its switch on. */
export const wordSearchDealer: DuelDealer = {
  canDeal: () => false,
  deal: () => {
    throw new Error("Tìm từ duel is not implemented yet");
  },
};
