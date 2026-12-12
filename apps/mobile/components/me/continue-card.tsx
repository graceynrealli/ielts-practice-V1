import { Link } from "expo-router";
import type { NextLesson } from "@ielts/shared";
import { StyleSheet, Text } from "react-native";
import { LEVEL_LABELS } from "../../lib/roadmap";
import { MIN_TOUCH, colors } from "../theme";
import { Card, cardStyles } from "./block";

export function ContinueCard({ next }: { next: NextLesson }) {
  if (next.kind === "done") {
    return (
      <Card title="Học tiếp">
        <Text style={cardStyles.muted}>Bạn đã học hết các bài hiện có!</Text>
      </Card>
    );
  }
  const label = next.kind === "continue" ? "Học tiếp" : "Bắt đầu học";
  return (
    <Card title="Học tiếp">
      <Text style={cardStyles.strong}>{next.lesson.title}</Text>
      <Text style={cardStyles.muted}>{LEVEL_LABELS[next.level]}</Text>
      <Link
        href={{ pathname: "/lessons/[slug]", params: { slug: next.lesson.slug } }}
        style={styles.button}
        accessibilityRole="link"
        accessibilityLabel={`${label}: ${next.lesson.title}`}
      >
        {label}
      </Link>
    </Card>
  );
}

export const buttonStyle = {
  backgroundColor: colors.primary,
  color: colors.primaryText,
  borderRadius: 8,
  minHeight: MIN_TOUCH,
  paddingVertical: 12,
  paddingHorizontal: 20,
  fontSize: 18,
  fontWeight: "600",
  textAlign: "center",
  overflow: "hidden",
} as const;

const styles = StyleSheet.create({ button: buttonStyle });
