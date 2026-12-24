import type { Outcome } from "@ielts/shared";

const PETALS = ["#ff6f9c", "#ffc21a", "#a77bff", "#ff8a3d", "#5ec8ff"];
const OUTCOME_TEXT: Record<Outcome, string> = { clean: "nở hoa", helped: "ra lá", revealed: "cây khô" };

const Plant = ({ outcome, index }: { outcome: Outcome; index: number }) =>
  outcome === "clean" ? (
    <svg viewBox="0 0 40 60" aria-hidden="true">
      <path d="M20 60V26" stroke="#1f7a3f" strokeWidth="4" />
      <path d="M20 48q-14-2-15-12 13-1 15 12" fill="#2f9e52" />
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="20" cy="9" rx="7" ry="10" fill={PETALS[index % PETALS.length]} transform={`rotate(${angle} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="6" fill="#fff3a8" />
    </svg>
  ) : (
    <svg viewBox="0 0 40 60" aria-hidden="true">
      <path d="M20 60V36" stroke="#1f7a3f" strokeWidth="4" />
      <path d="M20 40q-15 0-16-13 15-1 16 13M20 38q2-15 16-14 0 13-16 14" fill={outcome === "helped" ? "#4fc46f" : "#a9a06a"} />
    </svg>
  );

/** One plot per word of the ván. */
export const Garden = ({ outcomes, total, current }: { outcomes: readonly Outcome[]; total: number; current: number }) => (
  <ul className="gc-garden" aria-label="Khu vườn của ván này">
    {Array.from({ length: total }, (_, i) => {
      const outcome = outcomes[i];
      return (
        <li key={i} data-now={i === current} aria-label={`Từ ${i + 1}: ${outcome ? OUTCOME_TEXT[outcome] : "chưa xong"}`}>
          {outcome ? <Plant outcome={outcome} index={i} /> : <span className="gc-seed" />}
        </li>
      );
    })}
  </ul>
);
