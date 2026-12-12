import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SectionView } from "../../components/lesson-sections";
import { ErrorView, LoadingView, MessageView } from "../../components/state-view";
import { MIN_TOUCH, colors } from "../../components/theme";
import { api } from "../../lib/api";
import { canPractice } from "../../lib/lesson-view";
import { useAsync } from "../../lib/use-async";

export default function LessonScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const load = useCallback(() => api.getLesson(String(slug)), [slug]);
  const { state, retry } = useAsync(load);
  const lesson = state.status === "ready" ? state.data : null;

  return (
    <SafeAreaView style={styles.safe} edges={["left", "right", "bottom"]}>
      <Stack.Screen options={{ headerShown: true, title: lesson?.title ?? "Bài học", headerBackTitle: "Lộ trình" }} />
      <ScrollView contentContainerStyle={styles.content}>
        {state.status === "loading" && <LoadingView label="Đang tải bài..." />}
        {state.status === "error" && <ErrorView message="Không tải được bài học." onRetry={retry} />}
        {state.status === "ready" && !lesson && <MessageView title="Không tìm thấy bài học." />}
        {lesson && (
          <>
            <Text style={styles.title} accessibilityRole="header">{lesson.title}</Text>
            {lesson.sections.map((section, index) => (
              <SectionView key={index} section={section} />
            ))}
            {canPractice(lesson) && (
              <Pressable
                style={styles.button}
                accessibilityRole="button"
                accessibilityLabel="Làm bài tập"
                onPress={() => router.push({ pathname: "/lessons/[slug]/practice", params: { slug: lesson.slug } })}
              >
                <Text style={styles.buttonText}>Làm bài tập</Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: "700", color: colors.text, marginBottom: 16 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    minHeight: MIN_TOUCH,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: colors.primaryText, fontSize: 18, fontWeight: "600" },
});
