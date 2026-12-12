import { useRouter } from "expo-router";
import { DIFFICULTY_LABEL, PASS_SCORE, type HistoryItem } from "@ielts/shared";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../text";
import { slugFromHref } from "../../lib/me-data";
import { Pill } from "../game/pill";
import { GameButton } from "../practice/game-button";
import { MIN_TAP, game } from "../theme";
import { Card, cardStyles } from "./block";

export const EMPTY_HISTORY_TEXT = "Bạn chưa làm bài nào. Bắt đầu với bài đầu tiên.";

/** A lesson passes only with a full score (the same rule as the result screen). */
export const isPass = (score: number): boolean => score >= PASS_SCORE;

/** `startSlug` is the first lesson to offer in the empty state; null hides the button. */
export function HistoryList({ items, startSlug }: { items: readonly HistoryItem[]; startSlug: string | null }) {
  const router = useRouter();
  const open = (slug: string) => router.push({ pathname: "/lessons/[slug]", params: { slug } });

  if (items.length === 0) {
    return (
      <Card title="Lịch sử làm bài">
        <Text style={cardStyles.muted}>{EMPTY_HISTORY_TEXT}</Text>
        {startSlug ? <GameButton label="Bắt đầu" onPress={() => open(startSlug)} /> : null}
      </Card>
    );
  }
  return (
    <Card title="Lịch sử làm bài">
      {items.map((item) => {
        const passed = isPass(item.score);
        const body = (
          <>
            <View style={styles.main}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={cardStyles.muted}>{item.difficulty ? `Mức ${DIFFICULTY_LABEL[item.difficulty]} · ${item.when}` : item.when}</Text>
            </View>
            <View style={styles.right}>
              <Pill label={passed ? "✓ Đạt" : "Chưa đạt"} tone={passed ? "ok" : "no"} />
              <Text style={styles.score}>{item.score}%</Text>
              {item.xpAwarded > 0 ? <Text style={styles.xp}>{`+${item.xpAwarded} XP`}</Text> : null}
            </View>
          </>
        );
        const level = item.difficulty ? `, mức ${DIFFICULTY_LABEL[item.difficulty]}` : "";
        const gain = item.xpAwarded > 0 ? `, nhận thêm ${item.xpAwarded} điểm XP` : "";
        const label = `${item.title}${level}, ${item.score} phần trăm, ${passed ? "đạt" : "chưa đạt"}${gain}, ${item.when}`;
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
    minHeight: MIN_TAP,
    paddingVertical: 10,
    borderTopWidth: 2,
    borderTopColor: game.line,
  },
  main: { flex: 1, gap: 2 },
  title: { fontSize: 17, fontWeight: "800", color: game.ink },
  right: { alignItems: "flex-end", gap: 2 },
  xp: { fontSize: 15, fontWeight: "900", color: game.sunInk },
  score: { fontSize: 17, fontWeight: "900", color: game.ink },
});
