import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LevelCard, LevelCardSkeleton } from "../../../../components/level-card";
import { GameButton } from "../../../../components/practice/game-button";
import { Mascot } from "../../../../components/practice/mascot";
import { ErrorView, MessageView } from "../../../../components/state-view";
import { Text, useWeightStyle } from "../../../../components/text";
import { game } from "../../../../components/theme";
import { api } from "../../../../lib/api";
import { levelCards } from "../../../../lib/difficulty-view";
import { useSession } from "../../../../lib/session";
import { deviceStore } from "../../../../lib/storage";
import { useAsync } from "../../../../lib/use-async";
import { useProgressBlock } from "../../../../lib/use-progress";
import { loadXpConfig } from "../../../../lib/xp-config";

/** Level picker between the theory page and the exercises: Dễ / Vừa / Khó, empty difficulties hidden (AC1-AC7). */
export default function LevelPickerScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { user, ready } = useSession();
  const titleWeight = useWeightStyle("900");
  const load = useCallback(() => api.getLesson(String(slug)), [slug]);
  const lesson = useAsync(load);
  // The XP config never fails (last saved value or 10/20/30), so the cards never wait on it for long.
  const loadConfig = useCallback(() => loadXpConfig(deviceStore, api), []);
  const config = useAsync(loadConfig);
  const progress = useProgressBlock().state;

  const data = lesson.state.status === "ready" ? lesson.state.data : null;
  const levels = useMemo(() => {
    if (!data || progress.status !== "ready") return null;
    return progress.data.find((p) => p.lessonId === data.id)?.levels ?? [];
  }, [data, progress]);
  const cards = useMemo(
    () => (data && config.state.status === "ready" ? levelCards(data, levels, config.state.data) : null),
    [data, levels, config.state],
  );
  const noExercises = cards !== null && cards.length === 0;
  const toLesson = () => router.replace({ pathname: "/lessons/[slug]", params: { slug: String(slug) } });

  return (
    <SafeAreaView style={styles.safe} edges={["left", "right", "bottom"]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Chọn mức",
          headerBackTitle: "Bài học",
          headerStyle: { backgroundColor: game.bg },
          headerShadowVisible: false,
          headerTintColor: game.mintInk,
          headerTitleStyle: { fontSize: 18, color: game.ink, ...titleWeight },
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {lesson.state.status === "error" && <ErrorView message="Không tải được bài học." onRetry={lesson.retry} />}
        {lesson.state.status === "ready" && !data && (
          <>
            <MessageView title="Không tìm thấy bài này." />
            <GameButton label="Về lộ trình" onPress={() => router.dismissTo("/roadmap")} />
          </>
        )}
        {(lesson.state.status === "loading" || (data && cards === null)) && (
          <View style={styles.list} accessibilityRole="progressbar" accessibilityLabel="Đang tải các mức">
            <LevelCardSkeleton /><LevelCardSkeleton /><LevelCardSkeleton />
          </View>
        )}
        {data && cards && (
          <>
            <View style={styles.head}>
              <Mascot mood="cheer" size={72} decorative />
              <View style={styles.headText}>
                <View style={styles.tail} />
                <Text style={styles.title} accessibilityRole="header">{data.title}</Text>
                <Text style={styles.sub}>Chọn mức phù hợp với bạn. Đúng hết các câu là đạt.</Text>
              </View>
            </View>
            {noExercises ? (
              <>
                <MessageView title="Bài này chưa có bài tập." />
                <GameButton label="Về bài học" onPress={toLesson} />
              </>
            ) : (
              <View style={styles.list}>
                {cards.map((card) => (
                  <LevelCard
                    key={card.difficulty}
                    card={card}
                    showStatus={progress.status === "ready"}
                    onPress={() =>
                      router.push({ pathname: "/lessons/[slug]/practice/[difficulty]", params: { slug: data.slug, difficulty: card.difficulty } })
                    }
                  />
                ))}
              </View>
            )}
            {progress.status === "error" && (
              <Text style={styles.note} accessibilityRole="alert">Chưa tải được kết quả từng mức. Bạn vẫn làm bài được.</Text>
            )}
            {ready && user === null && (
              <Text style={styles.note}>Đăng nhập để giữ tiến độ trên mọi thiết bị.</Text>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  headText: {
    flex: 1, gap: 2, backgroundColor: game.card, borderWidth: 2, borderBottomWidth: 3, borderColor: game.line, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  tail: {
    position: "absolute", left: -8, top: 24, width: 14, height: 14, backgroundColor: game.card,
    borderLeftWidth: 2, borderBottomWidth: 2, borderColor: game.line, transform: [{ rotate: "45deg" }],
  },
  title: { fontSize: 20, fontWeight: "800", color: game.ink, lineHeight: 26 },
  sub: { fontSize: 15, fontWeight: "600", color: game.muted },
  list: { gap: 12 },
  note: { fontSize: 15, fontWeight: "700", color: game.muted, textAlign: "center" },
});
