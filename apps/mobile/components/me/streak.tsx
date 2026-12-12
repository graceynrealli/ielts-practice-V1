import { streakLabel } from "@ielts/shared";
import { StyleSheet, Text, View } from "react-native";
import type { AsyncState } from "../../lib/use-async";
import { colors } from "../theme";

/** Hidden while loading, on error (the streak is optional) and when there is no streak. */
export function Streak({ state }: { state: AsyncState<number> }) {
  const label = state.status === "ready" ? streakLabel(state.data) : null;
  if (!label) return null;
  return (
    <View style={styles.box} accessibilityRole="summary" accessibilityLabel={`Chuỗi ngày học: ${label}`}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.tipBg, borderRadius: 12, padding: 16 },
  text: { fontSize: 20, fontWeight: "700", color: colors.text },
});
