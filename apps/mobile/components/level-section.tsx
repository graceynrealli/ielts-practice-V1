import { Link } from "expo-router";
import { levelProgressLabel, type LevelProgress, type ProgressEntry } from "@ielts/shared";
import { StyleSheet, Text, View } from "react-native";
import { STATUS_LABELS, bestScoreLabel, statusOf } from "../lib/me-data";
import { LEVEL_LABELS, type LevelRow } from "../lib/roadmap";
import { MIN_TOUCH, colors } from "./theme";

/** `progress` is null until it is known (or when it failed): the level then shows only the lesson count. */
export function LevelSection({ row, summary, progress }: {
  row: LevelRow;
  summary?: LevelProgress | undefined;
  progress?: ReadonlyMap<string, ProgressEntry> | null;
}) {
  const count = row.lessons.length;
  const countText = count === 0 ? "Đang soạn" : summary ? `${levelProgressLabel(summary.completed, summary.total)} bài hoàn thành` : `${count} bài`;
  return (
    <View style={styles.section}>
      <View style={styles.heading} accessibilityRole="header">
        <Text style={styles.title}>{LEVEL_LABELS[row.level]}</Text>
        <View style={styles.badge} accessibilityLabel={countText}>
          <Text style={styles.badgeText}>{countText}</Text>
        </View>
      </View>
      {row.lessons.map((lesson) => {
        const entry = progress?.get(lesson.id);
        const status = progress ? statusOf(entry) : null;
        const best = bestScoreLabel(entry);
        return (
          <View key={lesson.id} style={styles.lessonBox}>
            <Link
              href={{ pathname: "/lessons/[slug]", params: { slug: lesson.slug } }}
              style={styles.lesson}
              accessibilityRole="link"
              accessibilityLabel={`Bài: ${lesson.title}${status ? `, ${STATUS_LABELS[status]}` : ""}${best ? `, ${best}` : ""}`}
            >
              {lesson.title}
            </Link>
            {status ? (
              <View style={styles.statusRow}>
                <View style={[styles.badge, status === "completed" && styles.done]}>
                  <Text style={styles.badgeText}>{STATUS_LABELS[status]}</Text>
                </View>
                {best ? <Text style={styles.best}>{best}</Text> : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8, marginBottom: 20 },
  heading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  title: { fontSize: 20, fontWeight: "700", color: colors.text },
  badge: { backgroundColor: colors.soft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  done: { backgroundColor: colors.tipBg },
  badgeText: { fontSize: 14, color: colors.muted },
  lessonBox: { gap: 4 },
  statusRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, paddingHorizontal: 4 },
  best: { fontSize: 14, color: colors.muted },
  lesson: {
    fontSize: 18,
    color: colors.text,
    minHeight: MIN_TOUCH,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
  },
});
