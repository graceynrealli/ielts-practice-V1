"use client";

import { clearSavedRound, loadSavedRound, saveRound, tabStorage } from "../../lib/games/ghepchu-save";
import { GhepChuGame } from "./ghepchu-game";
import { MemoryGame } from "./memory-game";
import { RoundRunner, type RoundResume } from "./round-runner";
import { WordSearchGame } from "./wordsearch-game";

const ghepChuResume: RoundResume = {
  restore: () => loadSavedRound(tabStorage(), Date.now()),
  begin: (round, startedAt) => {
    if (round.game === "ghepchu") saveRound(tabStorage(), { round, answers: [], startedAt });
  },
  clear: () => clearSavedRound(tabStorage()),
};

export const MemoryPage = () => <RoundRunner game="memory" title="Lật thẻ" render={(api) => <MemoryGame {...api} />} />;
export const GhepChuPage = () => <RoundRunner game="ghepchu" title="Ghép chữ" resume={ghepChuResume} render={(api) => <GhepChuGame {...api} />} />;
export const WordSearchPage = () => <RoundRunner game="wordsearch" title="Tìm từ" render={(api) => <WordSearchGame {...api} />} />;
