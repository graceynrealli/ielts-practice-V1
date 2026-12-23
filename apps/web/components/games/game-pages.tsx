"use client";

import type { GameTopic, WordSearchLevel } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { getTopics, type RoundOptions } from "../../lib/games/client";
import { GhepChuGame } from "./ghepchu-game";
import { MemoryGame } from "./memory-game";
import { RoundRunner } from "./round-runner";
import { WordSearchGame } from "./wordsearch-game";
import { WordSearchChooser, WordSearchStatus } from "./wordsearch-screens";

export const MemoryPage = () => <RoundRunner game="memory" title="Lật thẻ" render={(api) => <MemoryGame {...api} />} />;
export const GhepChuPage = () => <RoundRunner game="ghepchu" title="Ghép chữ" render={(api) => <GhepChuGame {...api} />} />;

export const WordSearchPage = () => {
  const [level, setLevel] = useState<WordSearchLevel>("easy");
  const [topic, setTopic] = useState<string | null>(null);
  const [topics, setTopics] = useState<GameTopic[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  /** Set while a ván is on screen; null shows the chooser. */
  const [dealt, setDealt] = useState<RoundOptions | null>(null);

  // Without the list the learner can still play every topic mixed.
  useEffect(() => {
    getTopics().then(setTopics).catch(() => undefined);
  }, []);

  const exit = useCallback(() => setDealt(null), []);
  const noWords = useCallback(() => {
    setNotice("Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé.");
    setDealt(null);
  }, []);

  if (!dealt) {
    return (
      <WordSearchChooser
        level={level}
        topic={topic}
        topics={topics}
        notice={notice}
        onLevel={setLevel}
        onTopic={(next) => {
          setTopic(next);
          setNotice(null);
        }}
        onStart={() => {
          setNotice(null);
          setDealt(topic ? { level, topic } : { level });
        }}
      />
    );
  }
  return (
    <RoundRunner
      game="wordsearch"
      title="Tìm từ"
      options={dealt}
      onNoWords={noWords}
      renderStatus={(status) => <WordSearchStatus status={status} onExit={exit} />}
      render={(api) => <WordSearchGame {...api} onExit={exit} />}
    />
  );
};
