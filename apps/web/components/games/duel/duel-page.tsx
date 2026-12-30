"use client";

// Styles first: what a game package imports must come after them in the cascade.
import "../ghepchu/ghepchu.css";
import "./duel.css";
import type { DuelGame, DuelRoomRef } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { getDuelGames, invitePath, normalizeCode, rememberRoom } from "../../../lib/games/duel-client";
import { Lobby } from "./lobby";
import { DuelNotice } from "./notice";
import { DUEL_UIS } from "./registry";
import { Room } from "./room";

/** Keeps the address on the room being shown, so a reload comes back to it. */
const showInAddress = (game: DuelGame, code: string | null): void => window.history.replaceState(null, "", invitePath(code, game));

const MAX_RETRY_MS = 10_000;

/** Which duels are on: null until the API has answered. A failure is asked again, by itself and on demand. */
const useDuelGames = () => {
  const [games, setGames] = useState<Record<DuelGame, boolean> | null>(null);
  const [failures, setFailures] = useState(0);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    let alive = true;
    getDuelGames().then(
      (value) => alive && setGames(value),
      () => alive && setFailures((n) => n + 1),
    );
    return () => {
      alive = false;
    };
  }, [asked]);

  const retry = useCallback(() => setAsked((n) => n + 1), []);
  useEffect(() => {
    if (failures === 0 || games !== null) return;
    const timer = setTimeout(retry, Math.min(MAX_RETRY_MS, 1_000 * 2 ** (failures - 1)));
    return () => clearTimeout(timer);
  }, [failures, games, retry]);

  return { games, failed: failures > 0, retry };
};

/** One game's duel: create or join a room, then everything that happens in it. A code of another game opens that game. */
export const DuelPage = ({ game: pageGame, initialCode }: { game: DuelGame; initialCode: string }) => {
  const { games, failed, retry } = useDuelGames();
  /** Rises to open a new connection to the same room, taking it back from another tab. */
  const [take, setTake] = useState(0);
  const [room, setRoom] = useState<DuelRoomRef | null>(null);
  const [game, setGame] = useState(pageGame);
  /** Only the first visit joins by itself: after leaving, the lobby waits for the player. */
  const [invited, setInvited] = useState(() => normalizeCode(initialCode));

  const enter = useCallback((ref: DuelRoomRef) => {
    showInAddress(ref.game, ref.code);
    rememberRoom(ref.code);
    setGame(ref.game);
    setRoom(ref);
  }, []);
  const exit = useCallback(() => {
    showInAddress(game, null);
    setInvited("");
    setRoom(null);
  }, [game]);

  if (games === null) {
    if (!failed) return <DuelNotice game={game} text="Đang mở…" />;
    return <DuelNotice game={game} mood="worry" text="Chưa kết nối được. Đang thử lại…" action={{ label: "Thử lại", run: retry }} />;
  }
  const ui = DUEL_UIS[game];
  // A switched-off game still takes a code: whoever is seated may come back, and the server refuses the rest.
  const open = games.ghepchu && ui !== null && (games[game] || room !== null || invited !== "");
  if (!ui || !open) return <DuelNotice game={game} mood="worry" text="Chưa vào được chế độ đấu đôi. Bạn thử lại sau nhé." />;
  if (!room) return <Lobby key={game} game={game} invitedCode={invited} onRoom={enter} />;
  return <Room key={`${room.roomId}:${take}`} game={game} roomId={room.roomId} onExit={exit} onTakeOver={() => setTake((n) => n + 1)} />;
};
