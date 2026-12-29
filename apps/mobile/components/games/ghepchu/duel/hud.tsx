import { GHEPCHU_DUEL_RULES, type DuelView } from "@ielts/shared";
import { StyleSheet, View } from "react-native";

import { Text } from "../../../text";
import { game } from "../../../theme";
import { MockButton } from "../../word-search-ui";

const ROUND_SECONDS = GHEPCHU_DUEL_RULES.roundMs / 1000;

/** My side and the other one. The other player stays in the list after leaving, so the name is kept. */
export const sidesOf = (view: DuelView) => ({
  me: view.players.find((p) => p.seat === view.you),
  other: view.players.find((p) => p.seat !== view.you),
});

/** Leave, score, word number and, while the word is open, the time left. */
export function Hud({ view, secondsLeft, onLeave }: { view: DuelView; secondsLeft?: number; onLeave: () => void }) {
  const { me, other } = sidesOf(view);
  const match = view.match!;
  const name = other?.nickname ?? "Bạn kia";
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <MockButton accessibilityLabel="Thoát trận" onPress={onLeave}><Text style={styles.strong}>✕</Text></MockButton>
        <View style={styles.score} accessible accessibilityLabel={`Tỉ số: bạn ${me?.score ?? 0}, ${name} ${other?.score ?? 0}`}>
          <Text style={styles.strong} numberOfLines={1}>{`Bạn ${me?.score ?? 0}  ·  ${other?.score ?? 0} ${name}`}</Text>
          <Text style={styles.small}>{`Từ ${match.roundIndex + 1}/${match.total}`}</Text>
        </View>
        {secondsLeft !== undefined && (
          <Text style={[styles.time, secondsLeft <= 5 && styles.hurry]} allowFontScaling={false} accessibilityLabel={`Còn ${secondsLeft} giây`}>{`${secondsLeft}s`}</Text>
        )}
      </View>
      {secondsLeft !== undefined && (
        <View style={styles.bar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={[styles.fill, secondsLeft <= 5 && styles.fillHurry, { width: `${Math.min(1, secondsLeft / ROUND_SECONDS) * 100}%` }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 12, gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  score: { flex: 1, alignItems: "center" },
  strong: { fontSize: 16, fontWeight: "900", color: game.ink },
  small: { fontSize: 13, fontWeight: "700", color: game.muted },
  time: { minWidth: 48, fontSize: 22, fontWeight: "900", color: game.ink, textAlign: "right" },
  hurry: { color: game.redInk },
  bar: { height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: game.line },
  fill: { height: "100%", backgroundColor: game.sun },
  fillHurry: { backgroundColor: game.red },
});
