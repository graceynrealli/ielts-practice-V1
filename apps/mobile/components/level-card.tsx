import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./text";
import { STATUS_MARK, type LevelCard as LevelCardData } from "../lib/difficulty-view";
import { Pill, type PillTone } from "./game/pill";
import { EDGE, game, radius } from "./theme";

/** The status always has a mark and a word; the colour only backs them up. */
const TONE = { not_started: "info", attempted: "warn", passed: "ok" } as const satisfies Record<LevelCardData["status"], PillTone>;

/** One difficulty on the picker: a big tap target (well over 48 dp) with the name, the counts, the XP and the status. */
export function LevelCard({ card, showStatus, onPress }: { card: LevelCardData; showStatus: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={showStatus ? card.accessibilityLabel : card.baseLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.main}>
        <Text style={styles.name}>{card.label}</Text>
        <Text style={styles.meta}>{`${card.questions} · ${card.levels}`}</Text>
        <Text style={styles.xp}>{card.xpText}</Text>
      </View>
      {showStatus ? <Pill label={`${STATUS_MARK[card.status]} ${card.statusText}`} tone={TONE[card.status]} /> : null}
    </Pressable>
  );
}

/** Grey bars where the three cards will be. */
export function LevelCardSkeleton() {
  return <View style={[styles.card, styles.skeleton]} accessible accessibilityLabel="Đang tải mức" />;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 88,
    padding: 14,
    backgroundColor: game.card,
    borderWidth: 2,
    borderBottomWidth: EDGE,
    borderColor: game.line,
    borderRadius: radius.card + 2,
  },
  pressed: { borderBottomWidth: 2, marginTop: EDGE - 2 },
  skeleton: { backgroundColor: game.line },
  main: { flex: 1, gap: 2 },
  name: { fontSize: 24, fontWeight: "900", color: game.ink },
  meta: { fontSize: 16, fontWeight: "700", color: game.muted },
  xp: { fontSize: 15, fontWeight: "900", color: game.sunInk },
});
