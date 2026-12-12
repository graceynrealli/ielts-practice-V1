"use client";

import { streakLabel } from "@ielts/shared";
import { usePathname } from "next/navigation";
import { useActivity } from "../lib/use-activity";
import { xpChipState } from "../lib/xp-total";
import { FlameIcon, XpIcon } from "./icons";

/** XP chip: a small placeholder while loading, "0 XP" when none, hidden only when the total is unknown. */
export const XpChip = ({ ready, totalXp }: { ready: boolean; totalXp: number | null }) => {
  const chip = xpChipState({ ready, totalXp });
  if (chip.kind === "hidden") return null;
  if (chip.kind === "loading") return <span className="stat-chip xp xp-wait" aria-hidden="true">&nbsp;</span>;
  return (
    <span className="stat-chip xp" role="status" aria-label={chip.label} title={chip.label}>
      <XpIcon />
      <span aria-hidden="true">{chip.value} XP</span>
    </span>
  );
};

/** Streak chip and XP chip in the header. The streak is hidden until known and when it is 0. */
export const HeaderStats = () => {
  const activity = useActivity(usePathname() ?? "");
  const label = activity.streak === null ? null : streakLabel(activity.streak);
  return (
    <>
      {label ? (
        <span className="stat-chip fire" role="status" aria-label={label} title={label}>
          <FlameIcon />
          {activity.streak}
        </span>
      ) : null}
      <XpChip ready={activity.ready} totalXp={activity.totalXp} />
    </>
  );
};
