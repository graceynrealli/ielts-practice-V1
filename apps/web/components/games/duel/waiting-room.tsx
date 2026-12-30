"use client";

import { DUEL_RULES, VOCAB_TOPIC_LABELS, type DuelRoomView, type DuelSession, type DuelSessionReply } from "@ielts/shared";
import { useEffect, useState } from "react";
import { avatarText, duelAckText, invitePath, roomSeats } from "../../../lib/games/duel-client";
import { DUEL_UIS } from "./registry";

const ROOM_MINUTES = DUEL_RULES.roomTtlMs / 60_000;
const COPIED_MS = 2_500;

type Player = DuelRoomView["players"][number];

const playerState = (player: Player): string => {
  if (!player.connected) return "Mất kết nối";
  return player.owner || player.ready ? "✓ Sẵn sàng" : "Chưa sẵn sàng";
};

const PlayerRow = ({ player, isMe }: { player: Player; isMe: boolean }) => {
  const name = isMe ? "Bạn" : player.nickname;
  return (
    <li className="gcd-player">
      <span className="gcd-avatar" data-me={isMe} aria-hidden="true">{isMe ? name.charAt(0) : avatarText(name)}</span>
      <span className="gc-grow">
        {name}
        <small className="gcd-small">{[player.owner ? "Chủ phòng" : "Khách", isMe ? player.nickname : null].filter(Boolean).join(" · ")}</small>
      </span>
      <span className="gcd-ready" data-on={player.connected && (player.owner || player.ready)}>{playerState(player)}</span>
    </li>
  );
};

const InviteCard = ({ code, game }: { code: string; game: DuelRoomView["game"] }) => {
  const [copied, setCopied] = useState(false);
  /** The link, shown to copy by hand when the browser has no clipboard. */
  const [link, setLink] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async (): Promise<void> => {
    const url = `${window.location.origin}${invitePath(code, game)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setLink(url);
    }
  };

  return (
    <section className="gcd-card gcd-center">
      <span className="gcd-small">Mã phòng</span>
      <strong className="gcd-code">{code}</strong>
      <button type="button" onClick={() => void copy()}>{copied ? "Đã sao chép link mời" : "Sao chép link mời"}</button>
      {link && <p className="gcd-link">Chọn cả đường link này rồi sao chép: {link}</p>}
      <span className="gcd-small">Phòng tự đóng sau {ROOM_MINUTES} phút không bắt đầu</span>
    </section>
  );
};

type WaitingProps = { view: DuelRoomView; session: DuelSession<DuelRoomView>; online: boolean; onLeave: () => void };

export const WaitingRoom = ({ view, session, online, onLeave }: WaitingProps) => {
  const { me, other, isOwner, canStart } = roomSeats(view);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ui = DUEL_UIS[view.game]!;
  const { topic } = view.settings;

  const act = async (request: () => Promise<DuelSessionReply>): Promise<void> => {
    setBusy(true);
    setProblem(null);
    setProblem(duelAckText(await request()));
    setBusy(false);
  };

  const hint = (): string => {
    if (!other) return "Gửi mã hoặc link cho bạn mình để cùng chơi.";
    if (isOwner) return canStart ? "Bạn kia đã sẵn sàng." : "Chờ bạn kia bấm Sẵn sàng.";
    return me?.ready ? "Chờ chủ phòng bấm Bắt đầu." : "Bấm Sẵn sàng khi bạn đã chuẩn bị xong.";
  };

  return (
    <div className="gc">
      <div className="gc-column">
        <div className="gc-hud">
          <h1 className="gcd-heading">Phòng chờ</h1>
          <span className="gc-grow" />
          <button type="button" className="gc-pill gc-close" onClick={onLeave} aria-label="Thoát">✕</button>
        </div>
        {!online && <p className="gc-notice" role="alert">Mất kết nối. Đang nối lại…</p>}
        {problem && <p className="gc-notice" role="alert">{problem}</p>}
        <InviteCard code={view.code} game={view.game} />
        <ul className="gcd-card" aria-label="Người chơi">
          {view.players.map((player) => <PlayerRow key={player.seat} player={player} isMe={player.seat === view.you} />)}
          {!other && <li className="gcd-small">Đang chờ người chơi thứ hai…</li>}
        </ul>
        <section className="gcd-card">
          <p>{ui.settingsSummary(view, topic ? (VOCAB_TOPIC_LABELS[topic] ?? topic) : "Trộn tất cả")}</p>
          <p className="gcd-small">{ui.rulesText}</p>
        </section>
        <span className="gc-grow" />
        <p className="gcd-center" aria-live="polite">{hint()}</p>
        {isOwner ? (
          <button type="button" className="gc-primary" disabled={!online || busy || !canStart} onClick={() => void act(session.startMatch)}>Bắt đầu</button>
        ) : (
          <button type="button" className="gc-primary" disabled={!online || busy} aria-pressed={me?.ready === true} onClick={() => void act(() => session.ready(!me?.ready))}>
            {me?.ready ? "Bỏ sẵn sàng" : "Sẵn sàng"}
          </button>
        )}
      </div>
    </div>
  );
};
