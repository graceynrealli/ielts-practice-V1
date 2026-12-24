"use client";

import type { DuelRoomRef } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { getDuelEnabled, invitePath, normalizeCode } from "../../../../lib/games/duel-client";
import { DuelNotice } from "./notice";
import { Lobby } from "./lobby";
import { Room } from "./room";
import "../ghepchu.css";
import "./duel.css";

/** Keeps the address on the room being shown, so a reload comes back to it. */
const showInAddress = (code: string | null): void => window.history.replaceState(null, "", invitePath(code));

/** Đấu Ghép chữ: create or join a room, then everything that happens in it. */
export const DuelPage = ({ initialCode }: { initialCode: string }) => {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [room, setRoom] = useState<DuelRoomRef | null>(null);
  /** Only the first visit joins by itself: after leaving, the lobby waits for the player. */
  const [invited, setInvited] = useState(() => normalizeCode(initialCode));

  useEffect(() => {
    void getDuelEnabled().then(setEnabled);
  }, []);

  const enter = useCallback((ref: DuelRoomRef) => {
    showInAddress(ref.code);
    setRoom(ref);
  }, []);
  const exit = useCallback(() => {
    showInAddress(null);
    setInvited("");
    setRoom(null);
  }, []);

  if (enabled === null) return <DuelNotice text="Đang mở…" />;
  if (!enabled) return <DuelNotice mood="worry" text="Chưa vào được chế độ đấu đôi. Bạn thử lại sau nhé." />;
  if (!room) return <Lobby invitedCode={invited} onRoom={enter} />;
  return <Room key={room.roomId} roomId={room.roomId} onExit={exit} />;
};
