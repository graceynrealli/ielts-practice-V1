import type { Roadmap } from "@ielts/shared";
import { nextLessonSlug } from "@ielts/shared";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import * as Crypto from "expo-crypto";
import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SaveNotice } from "../../../components/practice/save-notice";
import { PracticeShell, type FinishedRun } from "../../../components/practice/practice-shell";
import { ErrorView, LoadingView, MessageView } from "../../../components/state-view";
import { colors, game } from "../../../components/theme";
import { api } from "../../../lib/api";
import { finishInputFor } from "../../../lib/save-result";
import { useSession } from "../../../lib/session";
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
  const { markStarted, saveResult } = useSession();
  const lessonId = state.status === "ready" && state.data ? state.data.lesson.id : null;
  const onStart = useCallback(() => {
    if (lessonId) void markStarted(lessonId);
  }, [markStarted, lessonId]);
  const onFinish = useCallback((run: FinishedRun) => {
    if (!lessonId) return;
    // Every run is saved as an attempt; only a full run that passes completes the lesson (canComplete).
    void saveResult(finishInputFor(lessonId, Crypto.randomUUID(), run));
  }, [saveResult, lessonId]);
  const data = state.status === "ready" ? state.data : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: data ? game.bg : colors.bg }} edges={data ? ["top", "left", "right", "bottom"] : ["left", "right", "bottom"]}>
      <Stack.Screen options={{ headerShown: !data, title: "Làm bài tập", headerBackTitle: "Bài học" }} />
      {state.status === "loading" && <ScrollView><LoadingView label="Đang tải bài tập..." /></ScrollView>}
      {state.status === "error" && <ScrollView><ErrorView message="Không tải được bài tập." onRetry={retry} /></ScrollView>}
      {state.status === "ready" && !data && <ScrollView><MessageView title="Không tìm thấy bài học." /></ScrollView>}
      {data && (
        <PracticeShell
          lesson={data.lesson}
          onStart={onStart}
          onFinish={onFinish}
          hasNext={data.nextSlug !== null}
          onNext={() => {
            if (data.nextSlug) router.replace({ pathname: "/lessons/[slug]", params: { slug: data.nextSlug } });
          }}
          onRoadmap={() => router.dismissTo("/")}
          onExit={() => {
            if (router.canGoBack()) router.back();
            else router.replace({ pathname: "/lessons/[slug]", params: { slug: data.lesson.slug } });
          }}
        />
      )}
      {data && <SaveNotice />}
    </SafeAreaView>
  );
}
