import type { ReactNode } from "react";
import { DIFFICULTY_LABEL, DIFFICULTIES, type XpValues } from "@ielts/shared";
import { AttemptsIcon, CheckIcon, FlameIcon, XpIcon } from "../icons";

const Stat = ({ icon, value, label, tone }: { icon: ReactNode; value: ReactNode; label: string; tone?: string }) => (
  <div className="card bigstat">
    <span className={`bigstat-icon ${tone ?? ""}`.trim()}>{icon}</span>
    <div>
      <strong>{value}</strong>
      <div className="sub">{label}</div>
    </div>
  </div>
);

interface Props {
  /** null while unknown: that card shows a dash instead of a made-up number. */
  streak: number | null;
  completed: number | null;
  total: number | null;
  attempts: number | null;
  /** Total XP; null while unknown (a dash, never an invented number). Omit to leave the card out. */
  totalXp?: number | null;
}

/** Big numbers: streak, finished lessons, attempts and total XP. */
export const StatCards = ({ streak, completed, total, attempts, totalXp }: Props) => (
  <section className={totalXp === undefined ? "tri" : "tri tri-four"} aria-label="Số liệu của bạn">
    {totalXp !== undefined && <Stat icon={<XpIcon />} value={totalXp ?? "–"} label="điểm XP" />}
    <Stat icon={<FlameIcon />} value={streak ?? "–"} label="ngày liên tiếp" />
    <Stat icon={<CheckIcon />} value={completed === null || total === null ? "–" : `${completed}/${total}`} label="bài đã xong" tone="ok" />
    <Stat icon={<AttemptsIcon />} value={attempts ?? "–"} label="lần làm bài" />
  </section>
);

/** AC44: XP received per difficulty, in words. Shown only when there is some XP and the split is known. */
export const XpByDifficulty = ({ xp }: { xp: XpValues | null }) => {
  if (!xp || DIFFICULTIES.every((d) => xp[d] === 0)) return null;
  return (
    <section className="card me-card" aria-label="XP theo cấp">
      <h2>XP theo cấp</h2>
      <ul className="xp-split">
        {DIFFICULTIES.map((d) => (
          <li key={d}>
            <span className={`lv-badge lv-badge-${d}`}>{DIFFICULTY_LABEL[d]}</span>
            <strong aria-label={`Cấp ${DIFFICULTY_LABEL[d]}: ${xp[d]} điểm XP`}>{xp[d]} XP</strong>
          </li>
        ))}
      </ul>
    </section>
  );
};
