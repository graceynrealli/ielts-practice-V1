import { DIFFICULTY_LABEL, DIFFICULTIES, type XpValues } from "@ielts/shared";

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
