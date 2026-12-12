"use client";

import { streakLabel } from "@ielts/shared";
import { usePathname } from "next/navigation";
import { useActivity } from "../lib/use-activity";
import { FlameIcon } from "./icons";

/**
 * Streak chip in the header. There is no XP data on the server, so no XP chip is shown.
 * Hidden until the streak is known and when it is 0.
 */
export const HeaderStats = () => {
  const activity = useActivity(usePathname() ?? "");
  const label = activity.streak === null ? null : streakLabel(activity.streak);
  if (!label) return null;
  return (
    <span className="stat-chip fire" role="status" aria-label={label} title={label}>
      <FlameIcon />
      {activity.streak}
    </span>
  );
};
