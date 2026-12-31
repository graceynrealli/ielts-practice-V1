import type { ContinueItem } from "@ielts/shared";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { TRACK_LABELS } from "../../lib/roadmap";
import { GameCard } from "../game/card";
import { GameButton } from "../practice/game-button";
import { Mascot } from "../practice/mascot";
import { Text } from "../text";
import { GAME_TOUCH, game } from "../theme";

/** The words are those of the web card (apps/web/components/me/continue-card.tsx). */
const describe = (item: ContinueItem) =>
  item.kind === "path"
    ? { where: `${TRACK_LABELS[item.track]} ${item.level}`, title: item.lesson.title, href: { pathname: "/lessons/[slug]" as const, params: { slug: item.lesson.slug } } }
    : {
        where: `Từ vựng ${item.deck.level}`,
        title: `Bài ${item.lesson.order} · xong ${item.done}/${item.total} bài`,
        href: { pathname: "/course/lessons/[lessonId]" as const, params: { lessonId: item.lesson.id } },
      };

/** "Học tiếp": the latest place with its button, and at most one more as a row. No item: all finished. */
export function HomeContinueCard({ items }: { items: readonly ContinueItem[] }) {
  const router = useRouter();
  const [first, second] = items;
  if (!first) {
    return (
      <GameCard style={styles.done}>
        <Mascot mood="cheer" size={56} decorative />
        <Text style={[styles.title, styles.fill]}>Bạn đã học hết các bài hiện có!</Text>
      </GameCard>
    );
  }
  const main = describe(first);
  const started = first.kind === "vocab" || first.started;
  const other = second ? describe(second) : null;
  return (
    <GameCard style={styles.card}>
      <View>
        <Text style={styles.eyebrow}>{`${started ? "Vừa học" : "Bài đầu tiên"} · ${main.where}`}</Text>
        <Text style={styles.title}>{main.title}</Text>
      </View>
      <GameButton tone="sun" label={started ? "Học tiếp" : "Bắt đầu học"} hint={main.title} onPress={() => router.push(main.href)} />
      {other ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Cũng đang học · ${other.where}: ${other.title}`}
          style={styles.also}
          onPress={() => router.push(other.href)}
        >
          <Text style={styles.eyebrow}>{`Cũng đang học · ${other.where}`}</Text>
          <Text style={styles.otherTitle}>{other.title}</Text>
        </Pressable>
      ) : null}
    </GameCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  done: { flexDirection: "row", alignItems: "center", gap: 14 },
  fill: { flex: 1 },
  eyebrow: { fontSize: 13, fontWeight: "800", color: game.mintInk, textTransform: "uppercase" },
  title: { fontSize: 20, fontWeight: "900", color: game.ink },
  also: { minHeight: GAME_TOUCH, justifyContent: "center", gap: 2, paddingTop: 10, borderTopWidth: 2, borderTopColor: game.line },
  otherTitle: { fontSize: 16, fontWeight: "800", color: game.ink },
});
