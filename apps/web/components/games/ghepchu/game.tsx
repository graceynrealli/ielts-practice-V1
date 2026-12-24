"use client";

import { useCallback, useState } from "react";
import type { RoundOptions } from "../../../lib/games/client";
import { RoundRunner } from "../round-runner";
import { MapScreen } from "./map-screen";
import { PlayScreen } from "./play-screen";
import { StatusScreen } from "./status-screen";
import "./ghepchu.css";

/** Ghép chữ: the topic map, then one ván at a time. */
export const GhepChuPage = () => {
  /** Set while a ván is on screen; null shows the map. */
  const [dealt, setDealt] = useState<RoundOptions | null>(null);
  /** The size and topic picked on the map, for "Ván mới" after a review. */
  const [picked, setPicked] = useState<RoundOptions>({});
  const [notice, setNotice] = useState<string | null>(null);

  const exit = useCallback(() => setDealt(null), []);
  const noWords = useCallback(() => {
    setNotice("Chưa đủ từ cho lựa chọn này. Bạn chọn chủ đề khác nhé.");
    setDealt(null);
  }, []);

  if (!dealt) {
    return (
      <MapScreen
        notice={notice}
        onStart={(options) => {
          setNotice(null);
          setPicked(options);
          setDealt(options);
        }}
      />
    );
  }
  return (
    <RoundRunner
      game="ghepchu"
      title="Ghép chữ"
      options={dealt}
      onNoWords={noWords}
      renderStatus={(status) => <StatusScreen status={status} onExit={exit} />}
      render={(api) => (
        <PlayScreen
          {...api}
          isReview={dealt.reviewOf !== undefined}
          onExit={exit}
          onReview={(roundId) => setDealt({ reviewOf: roundId })}
          // A new object even for the same choice, so a new ván is dealt.
          onNewRound={() => setDealt({ ...picked })}
        />
      )}
    />
  );
};
