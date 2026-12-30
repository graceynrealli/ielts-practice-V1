import { DIFFICULTY_LABEL, DIFFICULTIES, type XpValues } from "@ielts/shared";

/**
 * AC44: XP received per difficulty, in words. Shown only when there is some XP and the split is known.
 * `gameXp` is its own item, so the items add up to the total (FEAT-032 AC30); an older API sends none.
 */
export const XpByDifficulty = ({ xp, gameXp }: { xp: XpValues | null; gameXp?: number | null | undefined }) => {
  const game = gameXp ?? 0;
  if (!xp || (game === 0 && DIFFICULTIES.every((d) => xp[d] === 0))) return null;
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
        {game > 0 && (
          <li>
            <span className="lv-badge">Game</span>
            <strong aria-label={`Game: ${game} điểm XP`}>{game} XP</strong>
          </li>
        )}
      </ul>
    </section>
  );
};
