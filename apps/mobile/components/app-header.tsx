import { streakLabel } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "./text";
import { useStreakBlock } from "../lib/use-progress";
import { Mascot } from "./practice/mascot";
import { game } from "./theme";

/** Orange-on-white chip "🔥 4". Renders nothing without a streak. */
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

/** Left side of the tab header: the mascot and the app name. */
export function HeaderBrand() {
  return (
    <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel="IELTS Practice">
      <Mascot mood="happy" size={36} decorative />
      <Text style={styles.name} importantForAccessibility="no">IELTS Practice</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 16 },
  name: { fontSize: 20, fontWeight: "900", color: game.mintInk },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginRight: 16,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: game.line,
    backgroundColor: game.card,
  },
  flame: { fontSize: 18 },
  days: { fontSize: 18, fontWeight: "900", color: "#9a3a00" },
});
