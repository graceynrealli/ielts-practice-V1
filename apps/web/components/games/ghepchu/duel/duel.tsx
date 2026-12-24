"use client";

import type { DuelRoomRef } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { getDuelEnabled, invitePath, normalizeCode, rememberRoom } from "../../../../lib/games/duel-client";
import { DuelNotice } from "./notice";
import { Lobby } from "./lobby";
import { Room } from "./room";
import "../ghepchu.css";
import "./duel.css";

/** Keeps the address on the room being shown, so a reload comes back to it. */
const showInAddress = (code: string | null): void => window.history.replaceState(null, "", invitePath(code));

const MAX_RETRY_MS = 10_000;

/** Whether the duel is on: null until the API has answered. A failure is asked again, by itself and on demand. */
const useDuelEnabled = () => {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [failures, setFailures] = useState(0);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    let alive = true;
    getDuelEnabled().then(
      (value) => alive && setEnabled(value),
      () => alive && setFailures((n) => n + 1),
    );
    return () => {
      alive = false;
    };
  }, [asked]);

  const retry = useCallback(() => setAsked((n) => n + 1), []);
  useEffect(() => {
    if (failures === 0 || enabled !== null) return;
    const timer = setTimeout(retry, Math.min(MAX_RETRY_MS, 1_000 * 2 ** (failures - 1)));
    return () => clearTimeout(timer);
  }, [failures, enabled, retry]);

  return { enabled, failed: failures > 0, retry };
};

/** Đấu Ghép chữ: create or join a room, then everything that happens in it. */
export const DuelPage = ({ initialCode }: { initialCode: string }) => {
  const { enabled, failed, retry } = useDuelEnabled();
  /** Rises to open a new connection to the same room, taking it back from another tab. */
  const [take, setTake] = useState(0);
  const [room, setRoom] = useState<DuelRoomRef | null>(null);
  /** Only the first visit joins by itself: after leaving, the lobby waits for the player. */
  const [invited, setInvited] = useState(() => normalizeCode(initialCode));

  const enter = useCallback((ref: DuelRoomRef) => {
    showInAddress(ref.code);
    rememberRoom(ref.code);
    setRoom(ref);
  }, []);
  const exit = useCallback(() => {
    showInAddress(null);
    setInvited("");
    setRoom(null);
  }, []);

  if (enabled === null) {
    if (!failed) return <DuelNotice text="Đang mở…" />;
    return <DuelNotice mood="worry" text="Chưa kết nối được. Đang thử lại…" action={{ label: "Thử lại", run: retry }} />;
  }
  if (!enabled) return <DuelNotice mood="worry" text="Chưa vào được chế độ đấu đôi. Bạn thử lại sau nhé." />;
  if (!room) return <Lobby invitedCode={invited} onRoom={enter} />;
  return <Room key={`${room.roomId}:${take}`} roomId={room.roomId} onExit={exit} onTakeOver={() => setTake((n) => n + 1)} />;
};
