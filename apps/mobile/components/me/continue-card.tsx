import { useRouter } from "expo-router";
import type { NextLesson } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import { LEVEL_LABELS } from "../../lib/roadmap";
import { GameCard } from "../game/card";
import { GameButton } from "../practice/game-button";
import { Mascot } from "../practice/mascot";
import { game } from "../theme";

export function ContinueCard({ next }: { next: NextLesson }) {
  const router = useRouter();
  if (next.kind === "done") {
    return (
      <GameCard>
        <View style={styles.row}>
          <Mascot mood="cheer" size={56} />
          <View style={styles.text}>
            <Text style={styles.title} accessibilityRole="header">Học tiếp</Text>
            <Text style={styles.sub}>Bạn đã học hết các bài hiện có!</Text>
          </View>
        </View>
      </GameCard>
    );
  }
  const label = next.kind === "continue" ? "Học tiếp" : "Bắt đầu học";
  return (
    <>
      <GameCard>
        <View style={styles.row}>
          <Mascot mood="cheer" size={56} />
          <View style={styles.text}>
            <Text style={styles.title} accessibilityRole="header">Học tiếp</Text>
            <Text style={styles.lesson}>{next.lesson.title}</Text>
            <Text style={styles.sub}>{LEVEL_LABELS[next.level]}</Text>
          </View>
        </View>
      </GameCard>
      <GameButton
        tone="sun"
        label={label}
        hint={next.lesson.title}
        onPress={() => router.push({ pathname: "/lessons/[slug]", params: { slug: next.lesson.slug } })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 18, fontWeight: "900", color: game.ink },
  lesson: { fontSize: 17, fontWeight: "800", color: game.ink },
  sub: { fontSize: 15, fontWeight: "600", color: game.muted },
});
