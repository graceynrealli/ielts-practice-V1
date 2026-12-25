import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./text";
import type { Track } from "@ielts/shared";
import { TRACK_LABELS, TRACK_ORDER } from "../lib/roadmap";
import { MIN_TAP, game } from "./theme";

/** Ngữ pháp / CEFR / IELTS as a segmented control in a rounded track; the chosen one is a white mint-ink pill. */
export function TrackTabs({ value, onChange }: { value: Track; onChange: (track: Track) => void }) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {TRACK_ORDER.map((track) => {
        const selected = track === value;
        return (
          <Pressable
            key={track}
            style={({ pressed }) => [
              styles.tab,
              selected && styles.tabSelected,
              pressed && styles.tabPressed,
            ]}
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
  row: {
    flexDirection: "row",
    gap: 4,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    padding: 4,
    borderRadius: 999,
    backgroundColor: game.line,
  },
  tab: {
    flex: 1,
    minHeight: MIN_TAP,
    paddingHorizontal: 8,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
  },
  tabSelected: { backgroundColor: game.card, borderBottomWidth: 2, borderBottomColor: game.lineDark },
  tabPressed: { opacity: 0.7 },
  label: { fontSize: 16, fontWeight: "800", color: game.muted },
  labelSelected: { color: game.mintInk },
});
