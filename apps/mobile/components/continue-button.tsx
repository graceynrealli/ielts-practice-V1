import { useRouter } from "expo-router";
import type { NextLesson } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "./text";
import { GameButton } from "./practice/game-button";
import { Mascot } from "./practice/mascot";
import { game } from "./theme";

/** One "Học tiếp" button at the top of the roadmap. */
export function ContinueButton({ next }: { next: NextLesson }) {
  const router = useRouter();
  if (next.kind === "done") {
    return (
      <View style={styles.done}>
        <Mascot mood="cheer" size={56} />
        <Text style={styles.doneText}>Bạn đã học hết các bài hiện có!</Text>
      </View>
    );
  }
  return (
    <View style={styles.box}>
      <GameButton
        small
        tone="sun"
        label={`Học tiếp: ${next.lesson.title}`}
        onPress={() => router.push({ pathname: "/lessons/[slug]", params: { slug: next.lesson.slug } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginBottom: 20 },
  done: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  doneText: { flex: 1, fontSize: 17, fontWeight: "800", color: game.ink },
});
