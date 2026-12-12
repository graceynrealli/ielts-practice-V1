import { levelProgressLabel, type LevelProgress } from "@ielts/shared";
import { StyleSheet, Text, View } from "react-native";
import { LEVEL_LABELS } from "../../lib/roadmap";
import { colors } from "../theme";
import { Card } from "./block";

export function LevelProgressList({ items }: { items: readonly LevelProgress[] }) {
  return (
    <Card title="Tiến độ theo trình độ">
      {items.map(({ level, completed, total }) => {
        const label = levelProgressLabel(completed, total);
        return (
          <View
            key={level}
            style={styles.row}
            accessible
            accessibilityLabel={total > 0 ? `${LEVEL_LABELS[level]}: ${completed} trên ${total} bài hoàn thành` : `${LEVEL_LABELS[level]}: đang soạn`}
          >
            <Text style={styles.level}>{LEVEL_LABELS[level]}</Text>
            <Text style={styles.count}>{total > 0 ? `${label} bài` : label}</Text>
            {total > 0 ? (
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.round((completed / total) * 100)}%` }]} />
              </View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 6, paddingVertical: 6 },
  level: { fontSize: 18, color: colors.text, flexShrink: 1 },
  count: { fontSize: 16, color: colors.muted },
  track: { width: "100%", height: 8, borderRadius: 4, backgroundColor: colors.soft, overflow: "hidden" },
  fill: { height: 8, backgroundColor: colors.primary },
});
