import type { ReactNode } from "react";
import { AttemptsIcon, CheckIcon, FlameIcon } from "../icons";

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
}

/** Three big numbers: streak, finished lessons, attempts. XP is not tracked, so there is no XP card. */
export const StatCards = ({ streak, completed, total, attempts }: Props) => (
  <section className="tri" aria-label="Số liệu của bạn">
    <Stat icon={<FlameIcon />} value={streak ?? "–"} label="ngày liên tiếp" />
    <Stat icon={<CheckIcon />} value={completed === null || total === null ? "–" : `${completed}/${total}`} label="bài đã xong" tone="ok" />
    <Stat icon={<AttemptsIcon />} value={attempts ?? "–"} label="lần làm bài" />
  </section>
);
