"use client";

import { DIFFICULTIES } from "@ielts/shared";
import { useActivity } from "../../lib/use-activity";
import { BlockLoading } from "./block-states";
import { SubPage } from "./sub-page";
import { XpByDifficulty } from "./xp-by-difficulty";

export const XpView = () => {
  const { ready, xpByDifficulty, gameXp } = useActivity();
  const empty = !xpByDifficulty || ((gameXp ?? 0) === 0 && DIFFICULTIES.every((d) => xpByDifficulty[d] === 0));
  return (
    <SubPage title="XP theo cấp">
      {!ready ? (
        <BlockLoading label="điểm XP" />
      ) : empty ? (
        <p className="card me-card">Chưa có điểm XP theo cấp. Làm một bài để bắt đầu.</p>
      ) : (
        <XpByDifficulty xp={xpByDifficulty} gameXp={gameXp} />
      )}
    </SubPage>
  );
};
