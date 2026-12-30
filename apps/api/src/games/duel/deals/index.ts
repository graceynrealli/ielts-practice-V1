import type { DuelGame } from "@ielts/shared";
import { ghepChuDealer } from "./ghepchu";
import { memoryDealer } from "./memory";
import type { DuelDealer } from "./types";
import { wordSearchDealer } from "./wordsearch";

export type { DealInput, DuelDealer } from "./types";

export const DUEL_DEALERS: Record<DuelGame, DuelDealer> = { ghepchu: ghepChuDealer, memory: memoryDealer, wordsearch: wordSearchDealer };
