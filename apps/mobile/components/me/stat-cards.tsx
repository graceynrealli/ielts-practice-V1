import { levelProgress, streakLabel, type ProgressEntry, type Roadmap } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import type { AsyncState } from "../../lib/use-async";
import { bestScore } from "../../lib/week";
import { game } from "../theme";

export interface StatValue {
  /** Big text, e.g. "4" or "1/2". */
  value: string;
  /** Small text under it. */
  caption: string;
  /** Screen-reader text. */
  label: string;
}

const DASH = "–";

/** The three numbers. Each one falls back to a dash while its data is loading or failed: the others still show. */
export const statValues = (
  streak: AsyncState<number>,
  progress: AsyncState<[Roadmap, ProgressEntry[]]>,
): [StatValue, StatValue, StatValue] => {
  const days = streak.status === "ready" ? streak.data : null;
  const sums =
    progress.status === "ready"
      ? levelProgress(progress.data[0], progress.data[1]).reduce(
          (acc, p) => ({ completed: acc.completed + p.completed, total: acc.total + p.total }),
          { completed: 0, total: 0 },
        )
      : null;
  const best = progress.status === "ready" ? bestScore(progress.data[1].filter((e) => e.status === "completed").map((e) => e.score)) : null;
  return [
    {
      value: days === null ? DASH : String(days),
      caption: "ngày liên tiếp",
      label: days === null ? "Chuỗi ngày học: chưa có dữ liệu" : `Chuỗi ngày học: ${streakLabel(days) ?? "0 ngày"}`,
    },
    {
      value: sums === null ? DASH : `${sums.completed}/${sums.total}`,
      caption: "bài đã xong",
      label: sums === null ? "Bài đã xong: chưa có dữ liệu" : `Bài đã xong: ${sums.completed} trên ${sums.total}`,
    },
    {
      value: best === null ? DASH : `${best}%`,
      caption: "điểm cao nhất",
      label: best === null ? "Điểm cao nhất: chưa có" : `Điểm cao nhất: ${best} phần trăm`,
    },
  ];
};

export function StatCards({ streak, progress }: { streak: AsyncState<number>; progress: AsyncState<[Roadmap, ProgressEntry[]]> }) {
  return (
    <View style={styles.row}>
      {statValues(streak, progress).map((s) => (
        <View key={s.caption} style={styles.card} accessible accessibilityLabel={s.label}>
          {/* One Text: big value, line break, caption. */}
          <Text style={styles.caption}>
            <Text style={styles.value}>{`${s.value}\n`}</Text>
            {s.caption}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  card: {
    flex: 1,
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 6,
    backgroundColor: game.card,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: game.line,
    borderRadius: 16,
  },
  value: { fontSize: 26, lineHeight: 32, fontWeight: "900", color: game.ink },
  caption: { fontSize: 14, fontWeight: "700", color: game.muted, textAlign: "center" },
});
