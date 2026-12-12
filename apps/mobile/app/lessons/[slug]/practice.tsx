import type { Roadmap } from "@ielts/shared";
import { nextLessonSlug } from "@ielts/shared";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PracticeShell } from "../../../components/practice/practice-shell";
import { ErrorView, LoadingView, MessageView } from "../../../components/state-view";
import { colors } from "../../../components/theme";
import { api } from "../../../lib/api";
import { useAsync } from "../../../lib/use-async";

/** Lesson plus the slug of the next lesson (null when unknown: offline roadmap or last lesson). */
const loadPractice = async (slug: string) => {
  const lesson = await api.getLesson(slug);
  if (!lesson) return null;
  let roadmap: Roadmap | null = null;
  const track = lesson.tracks[0];
  if (track) {
    try {
      roadmap = await api.getRoadmap(track);
    } catch {
      roadmap = null;
    }
  }
  return { lesson, nextSlug: roadmap ? nextLessonSlug(roadmap, lesson.id) : null };
};

export default function PracticeScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const load = useCallback(() => loadPractice(String(slug)), [slug]);
  const { state, retry } = useAsync(load);
  const data = state.status === "ready" ? state.data : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["left", "right", "bottom"]}>
      <Stack.Screen options={{ headerShown: true, title: "Làm bài tập", headerBackTitle: "Bài học" }} />
      {state.status === "loading" && <ScrollView><LoadingView label="Đang tải bài tập..." /></ScrollView>}
      {state.status === "error" && <ScrollView><ErrorView message="Không tải được bài tập." onRetry={retry} /></ScrollView>}
      {state.status === "ready" && !data && <ScrollView><MessageView title="Không tìm thấy bài học." /></ScrollView>}
      {data && (
        <PracticeShell
          lesson={data.lesson}
          hasNext={data.nextSlug !== null}
          onNext={() => {
            if (data.nextSlug) router.replace({ pathname: "/lessons/[slug]", params: { slug: data.nextSlug } });
          }}
          onRoadmap={() => router.dismissTo("/")}
        />
      )}
    </SafeAreaView>
  );
}
