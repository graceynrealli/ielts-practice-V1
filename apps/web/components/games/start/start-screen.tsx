import { firstWinLine, GAME_START_TEXT, TOPIC_PATH_SWAY, VOCAB_TOPIC_FALLBACK_ICON, VOCAB_TOPIC_ICONS } from "@ielts/shared";
import type { ReactNode } from "react";
import { Mascot } from "../../practice/mascot";
import "../ghepchu/ghepchu.css";
import { useFirstWin } from "./use-first-win";
import { AppLink } from "../../app-link";

type StartShellProps = {
  title: string;
  tagline: string;
  /** Left of the close button, e.g. the hint balance. */
  hud?: ReactNode;
  children: ReactNode;
};

/** The screen before a ván: Ghép chữ's garden, shared by every game. */
export const StartShell = ({ title, tagline, hud, children }: StartShellProps) => (
  <div className="gc">
    <div className="gc-column">
      <div className="gc-hud">
        {hud}
        <span className="gc-grow" />
        <AppLink className="gc-pill gc-close" href="/games" aria-label="Đóng game">✕</AppLink>
      </div>
      <div className="gc-title">
        <Mascot mood="happy" size={88} />
        <h1>{title}</h1>
        <p>{tagline}</p>
      </div>
      {children}
    </div>
  </div>
);

/** Playing alone: the one filled button of the screen. */
export const SoloButton = ({ note, busy = false, onClick }: { note?: string; busy?: boolean; onClick: () => void }) => (
  <button type="button" className="gc-primary gc-solo" disabled={busy} onClick={onClick}>
    <b>{busy ? "Đang chia từ…" : GAME_START_TEXT.solo}</b>
    {note && <small>{note}</small>}
  </button>
);

/** What playing earns, and under it today's first-ván bonus when the API can say (AC21). */
export const Reward = ({ text = GAME_START_TEXT.reward }: { text?: string }) => {
  const bonus = firstWinLine(useFirstWin());
  return (
    <>
      <p className="gc-reward">{text}</p>
      {bonus && <p className="gc-reward">{bonus}</p>}
    </>
  );
};

export type TopicNode = { key: string; name: string; small: string; disabled?: boolean; extra?: ReactNode };

export const TopicPath = ({ nodes, onPick }: { nodes: readonly TopicNode[]; onPick: (key: string) => void }) => (
  <>
    <p className="gc-pick">{GAME_START_TEXT.pickTopic}</p>
    <div className="gc-path">
      {nodes.map((node, i) => (
        <button
          key={node.key}
          type="button"
          className="gc-node"
          style={{ transform: `translateX(${Math.round(Math.sin(i * 1.1) * TOPIC_PATH_SWAY)}px)` }}
          disabled={node.disabled}
          onClick={() => onPick(node.key)}
        >
          <span className="gc-disc" aria-hidden="true">{VOCAB_TOPIC_ICONS[node.key] ?? VOCAB_TOPIC_FALLBACK_ICON}</span>
          <span className="gc-name">{node.name}</span>
          {node.extra}
          <small>{node.small}</small>
        </button>
      ))}
    </div>
  </>
);
