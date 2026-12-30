import { bonusLine } from "@ielts/shared";

/** The bonus of the day's first ván, on its own line of a result; nothing when none was paid (AC23). */
export const BonusLine = ({ xpBonus, className }: { xpBonus: number | undefined; className?: string }) => {
  const text = bonusLine(xpBonus);
  return text ? <p className={className}>{text}</p> : null;
};
