import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { LEVEL_LABELS, type LevelRow } from "../lib/roadmap";
import { MIN_TOUCH, colors } from "./theme";

export function LevelSection({ row }: { row: LevelRow }) {
  const count = row.lessons.length;
  return (
    <View style={styles.section}>
      <View style={styles.heading} accessibilityRole="header">
        <Text style={styles.title}>{LEVEL_LABELS[row.level]}</Text>
        <View style={styles.badge} accessibilityLabel={count > 0 ? `${count} bài` : "Đang soạn"}>
          <Text style={styles.badgeText}>{count > 0 ? `${count} bài` : "Đang soạn"}</Text>
        </View>
      </View>
      {row.lessons.map((lesson) => (
        <Link
          key={lesson.id}
          href={{ pathname: "/lessons/[slug]", params: { slug: lesson.slug } }}
          style={styles.lesson}
          accessibilityRole="link"
          accessibilityLabel={`Bài: ${lesson.title}`}
        >
          {lesson.title}
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8, marginBottom: 20 },
  heading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  title: { fontSize: 20, fontWeight: "700", color: colors.text },
  badge: { backgroundColor: colors.soft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 14, color: colors.muted },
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
