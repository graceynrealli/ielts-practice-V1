"use client";

import { GhepChuGame } from "./ghepchu-game";
import { MemoryGame } from "./memory-game";
import { RoundRunner } from "./round-runner";
import { WordSearchGame } from "./wordsearch-game";

export const MemoryPage = () => <RoundRunner game="memory" title="Lật thẻ" render={(api) => <MemoryGame {...api} />} />;
export const GhepChuPage = () => <RoundRunner game="ghepchu" title="Ghép chữ" render={(api) => <GhepChuGame {...api} />} />;
export const WordSearchPage = () => <RoundRunner game="wordsearch" title="Tìm từ" render={(api) => <WordSearchGame {...api} />} />;
