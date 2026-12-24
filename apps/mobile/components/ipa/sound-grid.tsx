import { IPA_SOUNDS, IPA_SOUND_GROUPS, type IpaSound } from "@ielts/shared";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "../text";
import { MIN_TAP, game } from "../theme";

/** All sounds by group; voiced consonants have a blue background. */
export function SoundGrid({ selectedId, onChoose }: { selectedId: string; onChoose: (sound: IpaSound) => void }) {
  return (
    <>
      {IPA_SOUND_GROUPS.map(({ group, title }) => (
        <View key={group} style={styles.group}>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          {group === "consonant" ? <Text style={styles.note}>Ô nền xanh là âm hữu thanh (dây thanh rung).</Text> : null}
          <View style={styles.grid}>
            {IPA_SOUNDS.filter((s) => s.group === group).map((s) => {
              const selected = s.id === selectedId;
              const voiced = group === "consonant" && s.frames.some((f) => f.pose.voiced);
              return (
                <Pressable
                  key={s.id}
                  style={[styles.cell, voiced && styles.voiced, selected && styles.selected]}
                  accessibilityRole="button"
                  accessibilityLabel={`Âm ${s.symbol}, ví dụ ${s.examples[0]}`}
                  accessibilityState={{ selected }}
                  onPress={() => onChoose(s)}
                >
                  <Text style={styles.symbol}>{s.symbol}</Text>
                  <Text style={styles.example}>{s.examples[0]}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  title: { fontSize: 20, fontWeight: "900", color: game.ink },
  note: { fontSize: 14, color: game.muted },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cell: {
    width: "22.5%",
    flexGrow: 1,
    maxWidth: 110,
    minHeight: MIN_TAP,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 2,
    borderColor: game.line,
    backgroundColor: game.card,
  },
  voiced: { backgroundColor: game.skySoft },
  selected: { backgroundColor: game.mintSoft, borderColor: game.mintDark },
  symbol: { fontSize: 24, fontWeight: "900", color: game.ink },
  example: { fontSize: 13, color: game.muted },
});
