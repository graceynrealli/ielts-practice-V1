import { Link } from "expo-router";
import type { NextLesson } from "@ielts/shared";
import { StyleSheet, Text } from "react-native";
import { colors } from "./theme";
import { buttonStyle } from "./me/continue-card";

/** One "Học tiếp" button at the top of the roadmap. */
export function ContinueButton({ next }: { next: NextLesson }) {
  if (next.kind === "done") return <Text style={styles.muted}>Bạn đã học hết các bài hiện có!</Text>;
  return (
    <Link
      href={{ pathname: "/lessons/[slug]", params: { slug: next.lesson.slug } }}
      style={buttonStyle}
      accessibilityRole="link"
      accessibilityLabel={`Học tiếp: ${next.lesson.title}`}
    >
      {`Học tiếp: ${next.lesson.title}`}
    </Link>
  );
}

const styles = StyleSheet.create({ muted: { fontSize: 16, color: colors.muted, marginBottom: 12 } });
