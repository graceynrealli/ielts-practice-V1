"use client";

import { GHEPCHU_DUEL_RULES, VOCAB_TOPIC_LABELS, type DuelSession, type DuelSessionReply, type DuelView } from "@ielts/shared";
import { useEffect, useState } from "react";
import { avatarText, duelAckText, duelStage, invitePath, roomSeats } from "../../../../lib/games/duel-client";
import { waitingView } from "../../../../lib/games/duel-match";
import { Countdown } from "./countdown";
import { MatchScreen } from "./match-screen";
import { DuelNotice } from "./notice";
import { useDeviceOnline } from "./use-device-online";
import { useDuelSession } from "./use-duel-session";

const ROOM_MINUTES = GHEPCHU_DUEL_RULES.roomTtlMs / 60_000;
const COPIED_MS = 2_500;

type Player = DuelView["players"][number];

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

const InviteCard = ({ code }: { code: string }) => {
  const [copied, setCopied] = useState(false);
  /** The link, shown to copy by hand when the browser has no clipboard. */
  const [link, setLink] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async (): Promise<void> => {
    const url = `${window.location.origin}${invitePath(code)}`;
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

type WaitingProps = { view: DuelView; session: DuelSession; online: boolean; onLeave: () => void };

export const WaitingRoom = ({ view, session, online, onLeave }: WaitingProps) => {
  const { me, other, isOwner, canStart } = roomSeats(view);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { topic, size } = view.settings;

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
        <InviteCard code={view.code} />
        <ul className="gcd-card" aria-label="Người chơi">
          {view.players.map((player) => <PlayerRow key={player.seat} player={player} isMe={player.seat === view.you} />)}
          {!other && <li className="gcd-small">Đang chờ người chơi thứ hai…</li>}
        </ul>
        <section className="gcd-card">
          <p>{topic ? (VOCAB_TOPIC_LABELS[topic] ?? topic) : "Trộn tất cả"} · {size} từ · {GHEPCHU_DUEL_RULES.roundMs / 1000} giây mỗi từ</p>
          <p className="gcd-small">Mỗi từ nộp 1 lần. Đúng được 1 điểm. Bằng điểm thì ai nhanh hơn thắng.</p>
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

/** Everything inside one room: the screen follows what the server says. */
export const Room = ({ roomId, onExit, onTakeOver }: { roomId: string; onExit: () => void; onTakeOver: () => void }) => {
  const { state, session } = useDuelSession(roomId);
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

  if (stage === "gone") return <DuelNotice mood="worry" text="Bạn không còn trong phòng này. Thường là do mất kết nối quá lâu." onBack={onExit} />;
  if (stage === "replaced") return <DuelNotice mood="worry" text="Bạn đang mở phòng này ở một tab hoặc thiết bị khác." action={{ label: "Chơi ở đây", run: onTakeOver }} />;
  if (stage === "off") return <DuelNotice mood="worry" text="Chế độ đấu đôi vừa tạm đóng. Bạn quay lại sau nhé." />;
  if (stage === "closed") return <DuelNotice mood="worry" text="Phòng đã đóng vì để quá lâu." onBack={onExit} />;
  if (stage === "offline") return <DuelNotice mood="worry" text="Chưa kết nối được. Đang thử lại…" onBack={onExit} />;
  const { view } = state;
  if (!view || !session || stage === "connecting" || stage === "left") return <DuelNotice text="Đang vào phòng…" />;
  const online = state.status === "online" && deviceOnline;
  if (stage === "countdown") return <Countdown view={view} clockOffset={state.clockOffset} online={online} />;
  const matchId = view.match?.matchId;
  const back = stage === "match" && dismissed === matchId;
  if (stage === "match" && !back) {
    return <MatchScreen view={view} session={session} clockOffset={state.clockOffset} online={online} onLeave={() => void leave()} onWaitingRoom={() => setDismissed(matchId ?? null)} />;
  }
  return <WaitingRoom view={back ? waitingView(view) : view} session={session} online={online} onLeave={() => void leave()} />;
};
