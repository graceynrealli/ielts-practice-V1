import { useRouter } from "expo-router";
import type { HistoryItem } from "@ielts/shared";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { slugFromHref } from "../../lib/me-data";
import { MIN_TOUCH, colors } from "../theme";
import { Card, cardStyles } from "./block";
import { buttonStyle } from "./continue-card";

export const EMPTY_HISTORY_TEXT = "Bạn chưa làm bài nào. Bắt đầu với bài đầu tiên.";

/** `startSlug` is the first lesson to offer in the empty state; null hides the button. */
export function HistoryList({ items, startSlug }: { items: readonly HistoryItem[]; startSlug: string | null }) {
  const router = useRouter();
  const open = (slug: string) => router.push({ pathname: "/lessons/[slug]", params: { slug } });

  if (items.length === 0) {
    return (
      <Card title="Lịch sử làm bài">
        <Text style={cardStyles.muted}>{EMPTY_HISTORY_TEXT}</Text>
        {startSlug ? (
          <Pressable style={styles.button} accessibilityRole="button" accessibilityLabel="Bắt đầu" onPress={() => open(startSlug)}>
            <Text style={styles.buttonText}>Bắt đầu</Text>
          </Pressable>
        ) : null}
      </Card>
    );
  }
  return (
    <Card title="Lịch sử làm bài">
      {items.map((item) => {
        const body = (
          <>
            <View style={styles.main}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={cardStyles.muted}>{item.when}</Text>
            </View>
            <Text style={styles.score}>{item.score}%</Text>
          </>
        );
        const label = `${item.title}, ${item.score} phần trăm, ${item.when}`;
        return item.href ? (
          <Pressable
            key={item.id}
            style={styles.row}
            accessibilityRole="link"
            accessibilityLabel={label}
            accessibilityHint="Mở bài học"
            onPress={() => open(slugFromHref(item.href ?? ""))}
          >
            {body}
          </Pressable>
        ) : (
          <View key={item.id} style={styles.row} accessible accessibilityLabel={label}>
            {body}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: MIN_TOUCH,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  main: { flex: 1, gap: 2 },
  title: { fontSize: 18, color: colors.text },
  score: { fontSize: 18, fontWeight: "700", color: colors.primary },
  button: { ...buttonStyle, justifyContent: "center", alignItems: "center" },
  buttonText: { color: colors.primaryText, fontSize: 18, fontWeight: "600" },
});
