import type { DuelGame } from "@ielts/shared";

/** What the frame knows of every duel, with or without its screen package. `webPath` goes into invites. */
export const DUEL_INFO = {
  ghepchu: { name: "Ghép chữ", route: "/games/ghep-chu-duel", webPath: "/games/ghepchu/duel" },
  memory: { name: "Lật thẻ", route: "/games/memory-duel", webPath: "/games/memory/duel" },
  wordsearch: { name: "Tìm từ", route: "/games/tim-tu-duel", webPath: "/games/wordsearch/duel" },
} as const satisfies Record<DuelGame, { name: string; route: string; webPath: string }>;
