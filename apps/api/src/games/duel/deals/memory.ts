import type { DuelDealer } from "./types";

/** Stub until FEAT-029 T3: no room of this game can be opened meanwhile, even with its switch on. */
export const memoryDealer: DuelDealer = {
  canDeal: () => false,
  deal: () => {
    throw new Error("Lật thẻ duel is not implemented yet");
  },
};
