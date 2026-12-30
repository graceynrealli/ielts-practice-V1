"use client";

import { xpViewState } from "../../lib/me-summary";
import { refreshActivity, useActivity } from "../../lib/use-activity";
import { BlockError, BlockLoading } from "./block-states";
import { SubPage } from "./sub-page";
import { XpByDifficulty } from "./xp-by-difficulty";

export const XpView = () => {
  const { ready, xpByDifficulty, gameXp } = useActivity();
  const state = xpViewState(ready, xpByDifficulty, gameXp);
  return (
    <SubPage title="XP theo cấp">
      {state === "loading" ? (
        <BlockLoading label="điểm XP" />
      ) : state === "error" ? (
        <BlockError onRetry={refreshActivity} />
      ) : state === "empty" ? (
        <p className="card me-card">Chưa có điểm XP theo cấp. Làm một bài để bắt đầu.</p>
      ) : (
        <XpByDifficulty xp={xpByDifficulty} gameXp={gameXp} />
      )}
    </SubPage>
  );
};
