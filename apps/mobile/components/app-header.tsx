import { streakLabel } from "@ielts/shared";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "./text";
import { useSession } from "../lib/session";
import { useStreakBlock, useXpBlock } from "../lib/use-progress";
import { xpChipLabel, xpChipText } from "../lib/xp-view";
import { game } from "./theme";

/** White chip "🔥 4". Renders nothing without a streak. */
export function StreakChip({ days }: { days: number }) {
  const label = streakLabel(days);
  if (!label) return null;
  return (
    <View style={styles.chip} accessible accessibilityRole="summary" accessibilityLabel={`Chuỗi ngày học: ${label}`}>
      <Text style={styles.flame} importantForAccessibility="no">🔥</Text>
      <Text style={styles.days}>{days}</Text>
    </View>
  );
}

/** Streak chip wired to the learner's data; hidden while loading, on error and at zero (the streak is optional). */
export function HeaderStreak() {
  const { state } = useStreakBlock();
  return state.status === "ready" ? <StreakChip days={state.data} /> : null;
}

/** Sun-coloured chip "120 XP". Always shows a number, "0 XP" included; read aloud as "Tổng 120 điểm XP" (AC43, AC48). */
export function XpChip({ total }: { total: number }) {
  return (
    <View style={[styles.chip, styles.xpChip]} accessible accessibilityRole="summary" accessibilityLabel={xpChipLabel(total)}>
      <Text style={styles.star} importantForAccessibility="no">⭐</Text>
      <Text style={styles.xp} importantForAccessibility="no">{xpChipText(total)}</Text>
    </View>
  );
}

/**
 * XP chip wired to the learner's data. While it reloads (after a result) the last number stays, so the chip does not
 * flicker; a small placeholder shows on the very first load; on error with nothing remembered the chip is hidden.
 */
export function HeaderXp() {
  const { state } = useXpBlock();
  const { user } = useSession();
  const userId = user?.id ?? null;
  // The last number belongs to one learner: a different user (or sign-out) starts again.
  const last = useRef<{ userId: string | null; total: number | null }>({ userId, total: null });
  if (last.current.userId !== userId) last.current = { userId, total: null };
  // An answer read for another user (not yet replaced after a user change) is ignored.
  if (state.status === "ready" && (state.data.owner ?? null) === userId) last.current.total = state.data.total;
  if (last.current.total !== null) return <XpChip total={last.current.total} />;
  if (state.status === "loading") {
    return <View style={[styles.chip, styles.placeholder]} accessible accessibilityLabel="Đang tải điểm XP" />;
  }
  return null; // error, or XP unknown (old server)
}

/** Right side of the tab header: XP, then the streak. */
export function HeaderStats() {
  return (
    <View style={styles.stats}>
      <HeaderXp />
      <HeaderStreak />
    </View>
  );
}

/** Left side of the tab header: the mascot and the app name. */
export function HeaderBrand() {
  return (
    <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel="IELTS Practice">
      <View style={styles.tile} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={styles.leaf} />
      </View>
      <Text style={styles.name} importantForAccessibility="no">IELTS Practice</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 16 },
  tile: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: game.mint,
    borderBottomWidth: 3,
    borderBottomColor: game.mintDark,
    alignItems: "center",
    justifyContent: "center",
  },
  leaf: { width: 14, height: 14, borderTopLeftRadius: 9, borderBottomRightRadius: 9, borderTopRightRadius: 2, borderBottomLeftRadius: 2, borderWidth: 2, borderColor: "#ffffff" },
  name: { fontSize: 20, fontWeight: "900", color: game.ink },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: game.line,
    backgroundColor: game.card,
  },
  xpChip: { backgroundColor: game.sunSoft, borderColor: game.sun },
  flame: { fontSize: 18 },
  stats: { flexDirection: "row", alignItems: "center", gap: 8, marginRight: 16 },
  star: { fontSize: 16 },
  xp: { fontSize: 18, fontWeight: "900", color: game.sunInk },
  placeholder: { width: 72, backgroundColor: game.line },
  days: { fontSize: 18, fontWeight: "900", color: "#9a3a00" },
});
