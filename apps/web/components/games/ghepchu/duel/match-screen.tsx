"use client";

import type { DuelSession, DuelView } from "@ielts/shared";
import { useState } from "react";
import { LeaveSheet } from "./leave-sheet";
import { DuelNotice } from "./notice";
import { Play } from "./play";
import { Result } from "./result";

export type MatchScreenProps = {
  view: DuelView;
  session: DuelSession;
  clockOffset: number;
  online: boolean;
  onLeave: () => void;
  /** Back to the waiting room of this room, once the opponent has walked out. */
  onWaitingRoom: () => void;
};

/** A match after its countdown: word by word, then the result. */
export const MatchScreen = ({ view, session, clockOffset, online, onLeave, onWaitingRoom }: MatchScreenProps) => {
  const [leaving, setLeaving] = useState(false);
  const match = view.match;
  if (!match) return null;
  if (match.result) return <Result key={match.matchId} view={view} session={session} online={online} onLeave={onLeave} onWaitingRoom={onWaitingRoom} />;
  if (!match.puzzle) return <DuelNotice text="Đang mở từ…" />;
  return (
    <Play
      key={`${match.matchId}:${match.roundIndex}`}
      view={view}
      session={session}
      clockOffset={clockOffset}
      online={online}
      onExit={() => setLeaving(true)}
      dialog={leaving && <LeaveSheet onStay={() => setLeaving(false)} onLeave={onLeave} />}
    />
  );
};
