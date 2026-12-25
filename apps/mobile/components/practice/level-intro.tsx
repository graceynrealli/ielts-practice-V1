import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import type { Exercise } from "@ielts/shared";
import { introFacts } from "../../lib/practice-view";
import { InlineText } from "../inline-text";
import { game } from "../theme";
import { Mascot } from "./mascot";

interface Props {
  exercise: Exercise;
  levelIndex: number;
  levelCount: number;
}

/** Shown before each level: who is cheering, what to do, how many questions and how long each gets. */
export function LevelIntro({ exercise, levelIndex, levelCount }: Props) {
  const facts = introFacts(exercise);
  return (
    <View style={styles.box}>
      <Mascot mood="cheer" size={120} decorative />
      <Text style={styles.cap}>{`Cấp ${levelIndex + 1}/${levelCount}`}</Text>
      <Text style={styles.title} accessibilityRole="header">{exercise.title}</Text>
      <InlineText text={exercise.instruction} style={styles.sub} />
      <View style={styles.chips}>
        {[facts.count, facts.time, facts.pass].map((text) => (
          <View key={text} style={styles.chip}><Text style={styles.chipText}>{text}</Text></View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", gap: 12, paddingVertical: 12 },
  cap: { fontSize: 14, fontWeight: "900", letterSpacing: 1, color: game.skyDark },
  title: { fontSize: 28, lineHeight: 36, fontWeight: "800", color: game.ink, textAlign: "center" },
  sub: { fontSize: 17, fontWeight: "600", color: game.muted, textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 2, borderColor: game.line, backgroundColor: game.card },
  chipText: { fontSize: 15, fontWeight: "900", color: game.ink },
});
