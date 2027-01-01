import { DIFFICULTY_LABEL, exercisesForDifficulty, nextLessonSlug, type Roadmap } from "@ielts/shared";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SaveNotice } from "../../../../components/practice/save-notice";
import { PracticeShell, type FinishedRun } from "../../../../components/practice/practice-shell";
import { GameButton } from "../../../../components/practice/game-button";
import { ErrorView, LoadingView, MessageView } from "../../../../components/state-view";
import { game } from "../../../../components/theme";
import { api } from "../../../../lib/api";
import { parseDifficulty } from "../../../../lib/difficulty-view";
import { finishInputFor } from "../../../../lib/save-result";
import { useSession } from "../../../../lib/session";
import { useAsync } from "../../../../lib/use-async";
import type { XpReceipt } from "../../../../lib/xp-view";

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

/** One difficulty of a lesson: runs only its exercises; the result saves with the difficulty and shows the XP (AC6, AC8, AC10). */
export default function PracticeLevelScreen() {
  const { slug, difficulty: rawDifficulty } = useLocalSearchParams<{ slug: string; difficulty: string }>();
  const difficulty = parseDifficulty(rawDifficulty);
  const router = useRouter();
  const load = useCallback(() => loadPractice(String(slug)), [slug]);
  const { state, retry } = useAsync(load);
  const { markStarted, saveResult } = useSession();
  const data = state.status === "ready" ? state.data : null;
  const lessonId = data ? data.lesson.id : null;
  const picked = useMemo(
    () => (data && difficulty ? exercisesForDifficulty(data.lesson, difficulty) : null),
    [data, difficulty],
  );
  /** XP of the run on screen: null while saving. A newer run replaces an older answer that arrives late. */
  const [xp, setXp] = useState<XpReceipt | null>(null);
  const runId = useRef(0);
  const [running, setRunning] = useState(false);
  const onStart = useCallback(() => {
    if (lessonId) void markStarted(lessonId);
  }, [markStarted, lessonId]);
  const onFinish = useCallback((run: FinishedRun) => {
    if (!lessonId || !difficulty || !picked) return;
    const mine = (runId.current += 1);
    setXp(null);
    // Every run is saved as an attempt; only a full run that passes completes the lesson and can give XP.
    void saveResult(finishInputFor(lessonId, Crypto.randomUUID(), run, { difficulty, indexMap: picked.indexMap })).then((receipt) => {
      if (runId.current === mine) setXp(receipt);
    });
  }, [saveResult, lessonId, difficulty, picked]);

  const pickerHref = { pathname: "/lessons/[slug]/practice", params: { slug: String(slug) } } as const;
  const toPicker = () => {
    if (router.canGoBack()) router.back();
    else router.replace(pickerHref);
  };
  const empty = data !== null && (difficulty === null || picked === null || picked.exercises.length === 0);
  const ready = data !== null && !empty && difficulty !== null && picked !== null;
  const title = difficulty ? `Mức ${DIFFICULTY_LABEL[difficulty]}` : "Luyện tập";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: game.bg }} edges={ready ? ["top", "left", "right", "bottom"] : ["left", "right", "bottom"]}>
      <Stack.Screen options={{ headerShown: !ready, title, headerBackTitle: "Chọn mức", gestureEnabled: !running }} />
      {state.status === "loading" && <ScrollView><LoadingView label="Đang tải bài tập..." /></ScrollView>}
      {state.status === "error" && <ScrollView><ErrorView message="Không tải được bài tập." onRetry={retry} /></ScrollView>}
      {state.status === "ready" && !data && <ScrollView><MessageView title="Không tìm thấy bài học." /></ScrollView>}
      {empty && (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <MessageView title="Mức này chưa có bài tập." />
          <GameButton label="Chọn mức khác" onPress={() => router.replace(pickerHref)} />
        </ScrollView>
      )}
      {ready && (
        <PracticeShell
          // A new difficulty is a new run: never reuse the state of another one.
          key={difficulty}
          exercises={picked.exercises}
          difficulty={difficulty}
          xp={xp}
          onStart={onStart}
          onFinish={onFinish}
          onRunningChange={setRunning}
          hasNext={data.nextSlug !== null}
          onNext={() => {
            if (!data.nextSlug) return;
            // Back to the roadmap first so the old lesson and level picker leave the back stack, then open the next lesson.
            router.dismissTo("/roadmap");
            router.push({ pathname: "/lessons/[slug]", params: { slug: data.nextSlug } });
          }}
          onRoadmap={() => router.dismissTo("/roadmap")}
          onOtherLevel={toPicker}
          onExit={toPicker}
        />
      )}
      {ready && <SaveNotice />}
    </SafeAreaView>
  );
}
