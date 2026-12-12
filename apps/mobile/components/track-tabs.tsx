import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Track } from "@ielts/shared";
import { TRACK_LABELS, TRACK_ORDER } from "../lib/roadmap";
import { MIN_TOUCH, colors } from "./theme";

export function TrackTabs({ value, onChange }: { value: Track; onChange: (track: Track) => void }) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {TRACK_ORDER.map((track) => {
        const selected = track === value;
        return (
          <Pressable
            key={track}
            style={[styles.tab, selected && styles.tabSelected]}
            accessibilityRole="tab"
            accessibilityLabel={TRACK_LABELS[track]}
            accessibilityState={{ selected }}
            onPress={() => onChange(track)}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{TRACK_LABELS[track]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, padding: 12, flexWrap: "wrap" },
  tab: {
    flexGrow: 1,
    minHeight: MIN_TOUCH,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  tabSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  label: { fontSize: 18, fontWeight: "600", color: colors.text },
  labelSelected: { color: colors.primaryText },
});
