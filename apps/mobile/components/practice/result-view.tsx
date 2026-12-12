import { correctAnswerText, explanationText, promptText, responseText, scoreOf, wrongResults } from "@ielts/shared";
import type { Exercise, PracticeState } from "@ielts/shared";
import { StyleSheet, Text, View } from "react-native";
import { scoreLine } from "../../lib/practice-view";
import { InlineText } from "../inline-text";
import { colors } from "../theme";
import { Button } from "./ui";

interface Props {
  exercises: readonly Exercise[];
  state: PracticeState;
  /** Results of the first full run, when `state` is a retry of it. */
  firstRun: PracticeState | null;
  /** true when a next lesson exists; otherwise the last button goes back to the roadmap. */
  hasNext: boolean;
  onRetryWrong: () => void;
  onRestart: () => void;
  onNext: () => void;
  onRoadmap: () => void;
}

export function ResultView({ exercises, state, firstRun, hasNext, onRetryWrong, onRestart, onNext, onRoadmap }: Props) {
  const wrong = wrongResults(state);
  const retrying = state.mode === "retry";
  return (
    <View style={styles.box}>
      <Text style={styles.title} accessibilityRole="header">
        {retrying ? "Kết quả làm lại câu sai" : "Hoàn thành bài tập"}
      </Text>
      <Text style={styles.score} accessibilityLiveRegion="polite">{scoreLine(scoreOf(state.results))}</Text>
      {retrying && firstRun && (
        <Text style={styles.muted}>
          Điểm lần đầu vẫn giữ nguyên: {firstRun.results.length === 0 ? "—" : scoreLine(scoreOf(firstRun.results))}
        </Text>
      )}

      {wrong.length === 0 ? (
        <View style={[styles.card, styles.right]}><Text style={styles.cardText}>✓ Bạn không sai câu nào.</Text></View>
      ) : (
        <View>
          <Text style={styles.heading} accessibilityRole="header">Câu sai ({wrong.length})</Text>
          {wrong.map((r) => {
            const exercise = exercises[r.levelIndex];
            if (!exercise) return null;
            const explanation = explanationText(exercise, r.itemIndex);
            return (
              <View key={`${r.levelIndex}:${r.itemIndex}`} style={[styles.card, styles.wrong]}>
                <Text style={styles.cardText}>✗ <InlineText text={promptText(exercise, r.itemIndex)} style={styles.bold} /></Text>
                <Text style={styles.cardText}>Bạn trả lời: {responseText(exercise, r.itemIndex, r.response) || "(trống)"}</Text>
                <Text style={styles.cardText}>
                  Đáp án đúng: <Text style={styles.bold}>{correctAnswerText(exercise, r.itemIndex)}</Text>
                </Text>
                {explanation !== "" && <InlineText text={explanation} style={styles.cardText} />}
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.actions}>
        {wrong.length > 0 && <Button label="Làm lại câu sai" onPress={onRetryWrong} />}
        <Button label="Làm lại cả bài" secondary onPress={onRestart} />
        {hasNext ? (
          <Button label="Bài tiếp theo" secondary onPress={onNext} />
        ) : (
          <Button label="Về lộ trình" secondary onPress={onRoadmap} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  title: { fontSize: 24, fontWeight: "700", color: colors.text },
  score: { fontSize: 22, fontWeight: "700", color: colors.primary },
  muted: { fontSize: 16, color: colors.muted },
  heading: { fontSize: 20, fontWeight: "700", color: colors.text, marginBottom: 8 },
  card: { borderWidth: 2, borderRadius: 8, padding: 12, marginBottom: 8, gap: 4 },
  right: { borderColor: colors.primary, backgroundColor: colors.tipBg },
  wrong: { borderColor: colors.error, backgroundColor: colors.warnBg },
  cardText: { fontSize: 18, color: colors.text },
  bold: { fontWeight: "700", fontSize: 18, color: colors.text },
  actions: { gap: 12, marginTop: 8 },
});
