import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./text";
import type { Track } from "@ielts/shared";
import { TRACK_LABELS, TRACK_ORDER } from "../lib/roadmap";
import { MIN_TAP, game } from "./theme";

/** IELTS / CEFR / Ngữ pháp as three chunky pills; the chosen one is sky blue. */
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
  row: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 },
  tab: {
    flex: 1,
    minHeight: MIN_TAP,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: game.line,
    backgroundColor: game.card,
    justifyContent: "center",
    alignItems: "center",
  },
  tabSelected: { backgroundColor: game.sky, borderColor: game.skyDark },
  tabPressed: { borderBottomWidth: 2, marginTop: 2 },
  label: { fontSize: 17, fontWeight: "900", color: game.ink },
  labelSelected: { color: game.onSky },
});
