import type { ReactNode } from "react";
import { BoltIcon, CheckIcon, FlameIcon } from "../icons";

const Tile = ({ tone, icon, value, label }: { tone: string; icon: ReactNode; value: string; label: string }) => (
  <li className={`me-tile me-tile-${tone}`}>
    <span className="me-tile-ico">{icon}</span>
    <strong>{value}</strong>
    <span>{label}</span>
  </li>
);

interface Props {
  /** null while unknown: the tile shows a dash instead of a made-up number. */
  totalXp: number | null;
  streak: number | null;
  completed: number | null;
  total: number | null;
}

export const StatTiles = ({ totalXp, streak, completed, total }: Props) => (
  <ul className="me-tiles" aria-label="Số liệu của bạn">
    <Tile tone="xp" icon={<BoltIcon />} value={totalXp === null ? "–" : `${totalXp} XP`} label="Điểm" />
    <Tile tone="streak" icon={<FlameIcon />} value={streak === null ? "–" : `${streak} ngày`} label="Chuỗi học" />
    <Tile tone="done" icon={<CheckIcon />} value={completed === null || total === null ? "–" : `${completed}/${total}`} label="Bài đã xong" />
  </ul>
);
