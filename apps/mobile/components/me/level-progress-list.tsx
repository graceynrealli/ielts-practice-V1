import { levelProgressLabel, type LevelProgress } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import { LEVEL_LABELS } from "../../lib/roadmap";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { GameProgress } from "../practice/game-bars";
import { game } from "../theme";
import { Card } from "./block";

export function LevelProgressList({ items }: { items: readonly LevelProgress[] }) {
  const reduce = useReduceMotion();
  return (
    <Card title="Tiến độ theo trình độ">
      {items.map(({ level, completed, total }) => {
        const label = levelProgressLabel(completed, total);
        return (
          <View key={level} style={styles.row}>
            <View
              style={styles.head}
              accessible
              accessibilityLabel={total > 0 ? `${LEVEL_LABELS[level]}: ${completed} trên ${total} bài hoàn thành` : `${LEVEL_LABELS[level]}: đang soạn`}
            >
              <Text style={styles.level}>{LEVEL_LABELS[level]}</Text>
              <Text style={styles.count}>{total > 0 ? `${label} bài` : label}</Text>
            </View>
            {total > 0 ? (
              <GameProgress
                fraction={completed / total}
                reduceMotion={reduce}
                label={`${LEVEL_LABELS[level]}: ${Math.round((completed / total) * 100)} phần trăm`}
                style={styles.bar}
              />
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { gap: 6, paddingVertical: 4 },
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 6 },
  level: { fontSize: 17, fontWeight: "800", color: game.ink, flexShrink: 1 },
  count: { fontSize: 15, fontWeight: "700", color: game.muted },
  bar: { height: 16 },
});
