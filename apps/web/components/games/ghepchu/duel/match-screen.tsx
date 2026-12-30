"use client";

import type { DuelView } from "@ielts/shared";
import { DuelNotice } from "../../duel/notice";
import type { DuelMatchProps } from "../../duel/types";
import { Play } from "./play";
import { Result } from "./result";

/** A match after its countdown: word by word, then the result. */
export const MatchScreen = (props: DuelMatchProps<DuelView>) => {
  const { view, session, clockOffset, online, onAskLeave, dialog } = props;
  const match = view.match;
  if (!match) return null;
  if (match.result) return <Result key={match.matchId} {...props} />;
  if (!match.puzzle) return <DuelNotice game="ghepchu" text="Đang mở từ…" />;
  return <Play key={`${match.matchId}:${match.roundIndex}`} view={view} session={session} clockOffset={clockOffset} online={online} onExit={onAskLeave} dialog={dialog} />;
};
