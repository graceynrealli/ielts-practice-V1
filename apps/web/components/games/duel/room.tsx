"use client";

import type { DuelGame, DuelRoomView } from "@ielts/shared";
import { useEffect, useState } from "react";
import { duelStage } from "../../../lib/games/duel-client";
import { waitingView } from "../../../lib/games/duel-match";
import { Countdown } from "./countdown";
import { LeaveSheet } from "./leave-sheet";
import { DuelNotice } from "./notice";
import { DUEL_UIS, SHOWABLE_GAMES } from "./registry";
import type { DuelMatchProps } from "./types";
import { useDeviceOnline } from "./use-device-online";
import { useDuelSession } from "./use-duel-session";
import { WaitingRoom } from "./waiting-room";

/** The game's own screens, with the leave question the frame asks for them. */
const MatchHost = (props: Omit<DuelMatchProps<DuelRoomView>, "onAskLeave" | "dialog">) => {
  const [leaving, setLeaving] = useState(false);
  const ui = DUEL_UIS[props.view.game]!;
  return <ui.Match {...props} onAskLeave={() => setLeaving(true)} dialog={leaving && <LeaveSheet warning={ui.leaveWarning} onStay={() => setLeaving(false)} onLeave={props.onLeave} />} />;
};

/** Everything inside one room: the screen follows what the server says. */
export const Room = ({ game, roomId, onExit, onTakeOver }: { game: DuelGame; roomId: string; onExit: () => void; onTakeOver: () => void }) => {
  const { state, session } = useDuelSession(roomId, SHOWABLE_GAMES);
  const stage = duelStage(state);
  const deviceOnline = useDeviceOnline();
  /** The match whose result the player has closed, to wait in the room for someone else. */
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    if (stage === "left") onExit();
  }, [stage, onExit]);

  /** Offline there is nobody to tell: the server frees the seat after the grace time. */
  const leave = async (): Promise<void> => {
    if (!session || !(await session.leave()).ok) onExit();
  };

  if (stage === "gone") return <DuelNotice game={game} mood="worry" text="Bạn không còn trong phòng này. Thường là do mất kết nối quá lâu." onBack={onExit} />;
  if (stage === "replaced") return <DuelNotice game={game} mood="worry" text="Bạn đang mở phòng này ở một tab hoặc thiết bị khác." action={{ label: "Chơi ở đây", run: onTakeOver }} />;
  if (stage === "off") return <DuelNotice game={game} mood="worry" text="Chế độ đấu đôi vừa tạm đóng. Bạn quay lại sau nhé." />;
  if (stage === "closed") return <DuelNotice game={game} mood="worry" text="Phòng đã đóng vì để quá lâu." onBack={onExit} />;
  if (stage === "offline") return <DuelNotice game={game} mood="worry" text="Chưa kết nối được. Đang thử lại…" onBack={onExit} />;
  const { view } = state;
  if (!view || !session || stage === "connecting" || stage === "left") return <DuelNotice game={game} text="Đang vào phòng…" />;
  const online = state.status === "online" && deviceOnline;
  if (stage === "countdown") return <Countdown view={view} clockOffset={state.clockOffset} online={online} />;
  const matchId = view.match?.matchId;
  const back = stage === "match" && dismissed === matchId;
  if (stage === "match" && !back) {
    return <MatchHost view={view} session={session} clockOffset={state.clockOffset} online={online} onLeave={() => void leave()} onWaitingRoom={() => setDismissed(matchId ?? null)} />;
  }
  return <WaitingRoom view={back ? waitingView(view) : view} session={session} online={online} onLeave={() => void leave()} />;
};
