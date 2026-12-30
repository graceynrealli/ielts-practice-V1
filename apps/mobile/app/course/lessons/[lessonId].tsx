import { COURSE_MAX_STARS, DIFFICULTIES, DIFFICULTY_LABEL, courseStars, newQuizSeed, type Difficulty } from "@ielts/shared";
import { Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CardsView } from "../../../components/course/cards-view";
import { QuizView } from "../../../components/course/quiz-view";
import { SaveLine, type SaveState } from "../../../components/course/save-line";
import { course, headerOptions } from "../../../components/course/ui";
import { GameCard } from "../../../components/game/card";
import { GameButton } from "../../../components/practice/game-button";
import { ErrorView, LoadingView } from "../../../components/state-view";
import { Text } from "../../../components/text";
import { api } from "../../../lib/api";
import { saveCourseCards } from "../../../lib/course-progress";
import { useAsync } from "../../../lib/use-async";
import { useCourseProgress } from "../../../lib/use-course-progress";

type LessonView = { name: "menu" } | { name: "cards" } | { name: "quiz"; difficulty: Difficulty; seed: number };

export default function CourseLessonScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const load = useCallback(() => api.getCourseLesson(String(lessonId)), [lessonId]);
  const { state, retry } = useAsync(load);
  const { progress, failed, reload, deps } = useCourseProgress();
  const [view, setView] = useState<LessonView>({ name: "menu" });
  const [reversed, setReversed] = useState(false);
  const [cardsSave, setCardsSave] = useState<SaveState | null>(null);

  const lesson = state.status === "ready" ? state.data : null;
  const mine = progress?.find((p) => p.lessonId === lesson?.id);
  const cardsDone = mine?.cardsDone ?? false;

  const exit = () => {
    setView({ name: "menu" });
    reload();
  };
  const reloadLesson = () => {
    setCardsSave(null);
    setView({ name: "menu" });
    retry();
  };
  const finishCards = async () => {
    if (!lesson) return;
    setView({ name: "menu" });
    setCardsSave({ status: "saving" });
    setCardsSave(await saveCourseCards(deps(), lesson.id, lesson.version));
    reload();
  };

  return (
    <SafeAreaView style={course.safe} edges={["left", "right", "bottom"]}>
      <Stack.Screen options={headerOptions(lesson?.title ?? "Bài từ vựng", "Bộ từ")} />
      <KeyboardAvoidingView style={course.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={course.content} keyboardShouldPersistTaps="handled">
          {state.status === "loading" && <LoadingView />}
          {state.status === "error" && <ErrorView message="Không tải được bài." onRetry={retry} />}
          {lesson && view.name === "cards" && <CardsView lesson={lesson} reversed={reversed} onDone={() => void finishCards()} onExit={exit} />}
          {lesson && view.name === "quiz" && (
            <QuizView key={view.seed} lesson={lesson} difficulty={view.difficulty} seed={view.seed} deps={deps} onReload={reloadLesson} onAgain={() => setView({ ...view, seed: newQuizSeed() })} onExit={exit} />
          )}
          {lesson && view.name === "menu" && (
            <>
              <Text style={course.sub}>{lesson.deckTitle} · {lesson.cards.length} thẻ · ★ {courseStars(mine)}/{COURSE_MAX_STARS}</Text>
              {failed && <ErrorView message="Không tải được tiến độ." onRetry={reload} />}
              {cardsSave && <SaveLine save={cardsSave} onRetry={() => void finishCards()} onReload={reloadLesson} />}
              <GameCard>
                <Text style={course.heading}>Học thẻ {cardsDone ? "★" : ""}</Text>
                <View style={course.pair}>
                  <View style={course.fill}>
                    <GameButton label="Từ → Nghĩa" small tone={reversed ? "plain" : "sky"} onPress={() => setReversed(false)} />
                  </View>
                  <View style={course.fill}>
                    <GameButton label="Nghĩa → Từ" small tone={reversed ? "sky" : "plain"} onPress={() => setReversed(true)} />
                  </View>
                </View>
                <GameButton label="Học thẻ" onPress={() => { setCardsSave(null); setView({ name: "cards" }); }} />
              </GameCard>
              <GameCard>
                <Text style={course.heading}>Bài tập</Text>
                {!cardsDone && <Text style={course.sub}>Xem hết thẻ để mở Bài tập.</Text>}
                <View style={course.pair}>
                  {DIFFICULTIES.map((d) => (
                    <View key={d} style={course.fill}>
                      <GameButton
                        label={`${DIFFICULTY_LABEL[d]}${mine?.passed.includes(d) ? " ★" : ""}`}
                        small
                        tone="plain"
                        disabled={!cardsDone}
                        onPress={() => setView({ name: "quiz", difficulty: d, seed: newQuizSeed() })}
                      />
                    </View>
                  ))}
                </View>
              </GameCard>
              <View style={course.pair}>
                {["Nghe viết", "Luyện nói"].map((name) => (
                  <View key={name} style={course.fill}>
                    <GameCard style={course.locked}>
                      <Text style={course.heading}>{name}</Text>
                      <Text style={course.sub}>Sắp có</Text>
                    </GameCard>
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
