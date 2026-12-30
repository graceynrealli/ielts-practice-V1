import { GAME_START_TEXT } from "@ielts/shared";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "../text";
import { game } from "../theme";
import { FirstWinPill } from "./start/first-win-pill";
import { Pill, SoloButton, StartShell } from "./start/start-screen";

/** A pair face up among cards face down: what the game is, before it starts. */
const SAMPLES = ["apple", null, "quả táo", null] as const;

export function MemoryStart({ onStart, onExit, duel }: { onStart: () => void; onExit: () => void; duel?: ReactNode }) {
  return (
    <StartShell title="Lật thẻ" tagline="Nhìn thật nhanh, rồi lật từng đôi." onClose={onExit}>
      <SoloButton onPress={onStart} />
      {duel}
      <Pill text={GAME_START_TEXT.reward} />
      <FirstWinPill />
      <View style={styles.samples} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {SAMPLES.map((text, i) => (
          <View key={i} style={[styles.card, text === null && styles.down, { transform: [{ rotate: i % 2 ? "4deg" : "-4deg" }] }]}>
            <Text style={text === null ? styles.mark : styles.word}>{text ?? "?"}</Text>
          </View>
        ))}
      </View>
      <Pill text="Mỗi đôi gồm một từ tiếng Anh và một nghĩa tiếng Việt." />
    </StartShell>
  );
}

const styles = StyleSheet.create({
  samples: { flexDirection: "row", gap: 10, marginTop: 16 },
  card: { flex: 1, height: 108, alignItems: "center", justifyContent: "center", backgroundColor: game.card, borderWidth: 4, borderColor: "#fff", borderRadius: 18, boxShadow: `0px 6px 0px ${game.line}` },
  down: { backgroundColor: game.sky, boxShadow: `0px 6px 0px ${game.skyDark}` },
  word: { fontSize: 17, fontWeight: "900", color: game.ink, textAlign: "center" },
  mark: { fontSize: 40, fontWeight: "900", color: game.onSky },
});
