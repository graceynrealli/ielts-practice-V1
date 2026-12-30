import { COURSE_MAX_STARS, courseStars, openCourseLessons } from "@ielts/shared";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { course, headerOptions } from "../../components/course/ui";
import { GameCard } from "../../components/game/card";
import { ErrorView, LoadingView } from "../../components/state-view";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { useAsync } from "../../lib/use-async";
import { useCourseProgress } from "../../lib/use-course-progress";

export default function CourseDeckScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const router = useRouter();
  const load = useCallback(() => api.getCourseDeck(String(deckId)), [deckId]);
  const { state, retry } = useAsync(load);
  const { progress, failed, reload } = useCourseProgress();
  const deck = state.status === "ready" ? state.data : null;
  const open = deck ? openCourseLessons(deck.lessons, progress ?? []) : new Set<string>();

  return (
    <SafeAreaView style={course.safe} edges={["left", "right", "bottom"]}>
      <Stack.Screen options={headerOptions("Bộ từ", "Lộ trình")} />
      <ScrollView contentContainerStyle={course.content}>
        {state.status === "loading" && <LoadingView />}
        {state.status === "error" && <ErrorView message="Không tải được bộ từ." onRetry={retry} />}
        {failed && <ErrorView message="Không tải được tiến độ." onRetry={reload} />}
        {deck && (
          <>
            <Text style={course.title} accessibilityRole="header">{deck.title}</Text>
            <Text style={course.sub}>{deck.cardCount} thẻ · {deck.lessonCount} bài</Text>
            {deck.lessons.map((lesson) => {
              const unlocked = progress !== null && open.has(lesson.id);
              const stars = courseStars(progress?.find((p) => p.lessonId === lesson.id));
              return (
                <Pressable
                  key={lesson.id}
                  disabled={!unlocked}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !unlocked }}
                  accessibilityLabel={`${lesson.title}, ${lesson.cardCount} thẻ, ${stars} trên ${COURSE_MAX_STARS} sao${unlocked ? "" : ", chưa mở"}`}
                  onPress={() => router.push({ pathname: "/course/lessons/[lessonId]", params: { lessonId: lesson.id } })}
                >
                  <GameCard style={[course.row, !unlocked && course.locked]}>
                    <View style={course.badge}><Text style={course.badgeText}>{lesson.order}</Text></View>
                    <View style={course.fill}>
                      <Text style={course.heading}>{lesson.title}</Text>
                      <Text style={course.sub}>{lesson.cardCount} thẻ · ★ {stars}/{COURSE_MAX_STARS}{unlocked ? "" : " · Chưa mở"}</Text>
                    </View>
                  </GameCard>
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
