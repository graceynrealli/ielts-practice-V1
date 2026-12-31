import { segmentLesson } from "@ielts/shared";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { AccessibilityInfo, Platform, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { Text, useWeightStyle } from "../../components/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { SegmentView } from "../../components/lesson-sections";
import { GameCard } from "../../components/game/card";
import { GameProgress } from "../../components/practice/game-bars";
import { GameButton } from "../../components/practice/game-button";
import { Mascot } from "../../components/practice/mascot";
import { StepPills } from "../../components/step-pills";
import { ErrorView, LoadingView, MessageView } from "../../components/state-view";
import { game } from "../../components/theme";
import { api } from "../../lib/api";
import { buildSteps, stepperView, useStepper } from "../../lib/lesson-steps";
import { canPractice } from "../../lib/lesson-view";
import { useAsync } from "../../lib/use-async";
import { useReduceMotion } from "../../lib/use-reduce-motion";

export default function LessonScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const load = useCallback(() => api.getLesson(String(slug)), [slug]);
  const { state, retry } = useAsync(load);
  const lesson = state.status === "ready" ? state.data : null;
  const practice = lesson ? canPractice(lesson) : false;
  const steps = useMemo(() => (lesson ? buildSteps(segmentLesson(lesson.sections), practice) : []), [lesson, practice]);
  const stepper = useStepper(steps.length);
  const view = stepperView(steps, stepper.index);
  const step = steps[view.index];
  const scroll = useRef<ScrollViewInstance>(null);
  const titleWeight = useWeightStyle("900");

  // Android reads the live region below; iOS ignores it, so announce step changes by hand.
  const announced = useRef<string | null>(null);
  const progressLabel = view.count > 1 ? view.progressLabel : null;
  useEffect(() => {
    if (Platform.OS !== "ios" || !progressLabel) return;
    if (announced.current !== null && announced.current !== progressLabel) AccessibilityInfo.announceForAccessibility(progressLabel);
    announced.current = progressLabel;
  }, [progressLabel]);

  const go = (action: () => void) => {
    action();
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const openPractice = () => {
    if (lesson) router.push({ pathname: "/lessons/[slug]/practice", params: { slug: lesson.slug } });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["left", "right", "bottom"]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Bài học",
          headerBackTitle: "Lộ trình",
          headerStyle: { backgroundColor: game.bg },
          headerShadowVisible: false,
          headerTintColor: game.mintInk,
          headerTitleStyle: { fontSize: 18, color: game.ink, ...titleWeight },
        }}
      />
      {lesson && (
        <View style={styles.titleRow}>
          <Mascot mood="happy" size={50} decorative />
          <Text style={styles.title} accessibilityRole="header">{lesson.title}</Text>
        </View>
      )}
      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        {state.status === "loading" && <LoadingView label="Đang tải bài..." />}
        {state.status === "error" && <ErrorView message="Không tải được bài học." onRetry={retry} />}
        {state.status === "ready" && !lesson && <MessageView title="Không tìm thấy bài học." />}
        {lesson && (
          <>
            {view.count > 1 && (
              <>
                <GameProgress
                  fraction={view.fraction}
                  reduceMotion={reduceMotion}
                  label="Tiến độ bài học"
                  style={styles.bar}
                />
                <StepPills steps={steps} current={view.index} onSelect={(i) => go(() => stepper.go(i))} />
                <Text style={styles.live} accessibilityLiveRegion={Platform.OS === "android" ? "polite" : "none"}>{view.progressLabel}</Text>
              </>
            )}
            {step?.kind === "segment" && <SegmentView sections={step.segment.sections} />}
            {step?.kind === "practice" && (
              <GameCard style={styles.practice}>
                <Mascot mood="cheer" size={110} />
                <Text style={styles.practiceTitle} accessibilityRole="header">Sẵn sàng làm bài tập?</Text>
                <Text style={styles.practiceText}>Chọn mức Dễ, Vừa hoặc Khó. Mỗi câu có đồng hồ. Đúng hết các câu của mức là đạt.</Text>
              </GameCard>
            )}
          </>
        )}
      </ScrollView>
      {lesson && steps.length > 0 && (view.count > 1 || practice) && (
        <View style={styles.bar2}>
          <View style={styles.back}>
            <GameButton small tone="plain" label="← Quay lại" disabled={!view.canBack} onPress={() => go(stepper.prev)} />
          </View>
          <View style={styles.next}>
            {step?.kind === "practice" ? (
              <GameButton small tone="sun" label="Luyện tập" onPress={openPractice} />
            ) : (
              <GameButton
                small
                label={view.nextLabel ?? "Về lộ trình"}
                onPress={view.nextLabel === null ? () => router.replace("/roadmap") : () => go(stepper.next)}
              />
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, paddingBottom: 24, gap: 14 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: game.line,
  },
  title: { flex: 1, fontSize: 24, fontWeight: "800", color: game.ink, lineHeight: 30 },
  bar: { height: 14 },
  live: { fontSize: 14, fontWeight: "700", color: game.muted },
  practice: { alignItems: "center", gap: 10, paddingVertical: 24 },
  practiceTitle: { fontSize: 22, fontWeight: "900", color: game.ink, textAlign: "center" },
  practiceText: { fontSize: 17, fontWeight: "600", color: game.muted, textAlign: "center" },
  bar2: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: game.card,
    borderTopWidth: 2,
    borderTopColor: game.line,
  },
  back: { flex: 1 },
  next: { flex: 1.6 },
});
