import {
  correctAnswerText, explanationText, isPassed, promptText, responseText, scoreOf, wrongResults,
} from "@ielts/shared";
import type { Exercise, PracticeState } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import { scoreLine, timedOutCount, xpOf } from "../../lib/practice-view";
import { InlineText } from "../inline-text";
import { game } from "../theme";
import { GameButton } from "./game-button";
import { Mascot } from "./mascot";

interface Props {
  exercises: readonly Exercise[];
  state: PracticeState;
  /** Results of the first full run, when `state` is a retry of it. */
  firstRun: PracticeState | null;
}

/** The first full run decides the lesson; a retry never changes that verdict. */
const lessonPassed = (state: PracticeState, firstRun: PracticeState | null): boolean =>
  isPassed(state.mode === "retry" && firstRun ? firstRun.results : state.results);

export function ResultView({ exercises, state, firstRun }: Props) {
  const wrong = wrongResults(state);
  const retrying = state.mode === "retry";
  const passed = isPassed(state.results);
  const score = scoreOf(state.results);
  const graded = state.results.filter((r) => r.correct !== null);
  const right = graded.filter((r) => r.correct === true).length;
  const timedOut = timedOutCount(state.results);
  return (
    <View style={styles.box}>
      <Mascot mood={passed ? "cheer" : "sad"} size={130} />
      <Text style={styles.title} accessibilityRole="header">
        {retrying ? "Kết quả làm lại câu sai" : passed ? "Bài hoàn thành!" : "Gần được rồi!"}
      </Text>
      {!retrying && (
        <View style={[styles.pill, passed ? styles.pass : styles.fail]} accessibilityLiveRegion="polite">
          <Text style={[styles.pillText, { color: passed ? game.mintInk : game.redInk }]}>
            {passed ? "✓ Đạt" : "✗ Chưa đạt (cần đúng hết)"}
          </Text>
        </View>
      )}
      <View style={styles.stats}>
        <Stat head="XP" value={`+${xpOf(state.results)}`} color={game.sunInk} />
        <Stat head="ĐÚNG" value={`${right}/${graded.length}`} color={game.mintDark} />
        <Stat head="ĐIỂM" value={score === null ? "—" : `${score}%`} color={game.skyDark} />
      </View>
      <Text style={styles.sub}>{scoreLine(score)}</Text>
      {timedOut > 0 && <Text style={styles.sub}>{`Hết giờ: ${timedOut} câu`}</Text>}
      {retrying && firstRun && (
        <Text style={styles.sub}>
          Điểm lần đầu vẫn giữ nguyên: {firstRun.results.length === 0 ? "—" : scoreLine(scoreOf(firstRun.results))}
        </Text>
      )}
      {!retrying && !passed && <Text style={styles.sub}>Chưa đạt, chưa tính hoàn thành lần này. Làm lại cả bài để đạt nhé.</Text>}

      {wrong.length === 0 ? (
        <View style={[styles.card, styles.cardRight]}><Text style={styles.cardText}>✓ Bạn không sai câu nào.</Text></View>
      ) : (
        <View style={styles.list}>
          <Text style={styles.heading} accessibilityRole="header">Câu sai ({wrong.length})</Text>
          {wrong.map((r) => {
            const exercise = exercises[r.levelIndex];
            if (!exercise) return null;
            const explanation = explanationText(exercise, r.itemIndex);
            const answer = responseText(exercise, r.itemIndex, r.response);
            return (
              <View key={`${r.levelIndex}:${r.itemIndex}`} style={[styles.card, styles.cardWrong]}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardText}>✗ <InlineText text={promptText(exercise, r.itemIndex)} style={styles.bold} /></Text>
                  {r.timedOut === true && <View style={styles.tag}><Text style={styles.tagText}>Hết giờ</Text></View>}
                </View>
                {r.timedOut === true ? (
                  answer !== "" && r.response.type !== "choice" && r.response.type !== "tap" ? (
                    <Text style={styles.cardText}>Bạn đang gõ (không chấm): {answer}</Text>
                  ) : null
                ) : (
                  <Text style={styles.cardText}>Bạn trả lời: {answer || "(trống)"}</Text>
                )}
                <Text style={styles.cardText}>
                  Đáp án đúng: <Text style={styles.bold}>{correctAnswerText(exercise, r.itemIndex)}</Text>
                </Text>
                {explanation !== "" && <InlineText text={explanation} style={styles.cardText} />}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function Stat({ head, value, color }: { head: string; value: string; color: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${head}: ${value}`}>
      <Text style={[styles.statHead, { backgroundColor: color }]}>{head}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

interface ActionProps extends Props {
  /** true when a next lesson exists; otherwise the pass button goes back to the roadmap. */
  hasNext: boolean;
  onRetryWrong: () => void;
  onRestart: () => void;
  onNext: () => void;
  onRoadmap: () => void;
}

/** Buttons under the result. A failed lesson leads with "Làm lại cả bài"; the wrong-only retry is review. */
export function ResultActions({ state, firstRun, hasNext, onRetryWrong, onRestart, onNext, onRoadmap }: ActionProps) {
  const hasWrong = wrongResults(state).length > 0;
  const passed = lessonPassed(state, firstRun);
  const forward = hasNext
    ? <GameButton label="Bài tiếp theo" onPress={onNext} />
    : <GameButton label="Về lộ trình" onPress={onRoadmap} />;
  if (passed) {
    return (
      <View style={styles.actions}>
        {forward}
        <GameButton label="Làm lại cả bài" tone="plain" onPress={onRestart} />
        {hasWrong && <GameButton label="Làm lại câu sai" tone="plain" onPress={onRetryWrong} />}
      </View>
    );
  }
  return (
    <View style={styles.actions}>
      <GameButton label="Làm lại cả bài" onPress={onRestart} />
      {hasWrong && (
        <>
          <GameButton label="Làm lại câu sai" tone="plain" onPress={onRetryWrong} />
          <Text style={styles.note}>Làm lại câu sai chỉ để ôn, không tính điểm.</Text>
        </>
      )}
      <GameButton label="Về lộ trình" tone="ghost" onPress={onRoadmap} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12, alignItems: "center" },
  title: { fontSize: 30, fontWeight: "900", color: game.ink, textAlign: "center" },
  pill: { paddingHorizontal: 18, paddingVertical: 6, borderRadius: 999 },
  pass: { backgroundColor: game.mintSoft },
  fail: { backgroundColor: game.redSoft },
  pillText: { fontSize: 16, fontWeight: "900" },
  stats: { flexDirection: "row", gap: 10, alignSelf: "stretch" },
  stat: { flex: 1, borderWidth: 2, borderColor: game.line, borderRadius: 16, overflow: "hidden", backgroundColor: game.card },
  statHead: { fontSize: 12, fontWeight: "900", letterSpacing: 1, color: "#ffffff", textAlign: "center", paddingVertical: 4 },
  statValue: { fontSize: 22, fontWeight: "900", color: game.ink, textAlign: "center", paddingVertical: 10 },
  sub: { fontSize: 16, fontWeight: "700", color: game.muted, textAlign: "center" },
  list: { alignSelf: "stretch", gap: 8 },
  heading: { fontSize: 20, fontWeight: "900", color: game.ink },
  card: { borderWidth: 2, borderRadius: 16, padding: 12, gap: 4, alignSelf: "stretch" },
  cardRight: { borderColor: game.mint, backgroundColor: game.mintSoft },
  cardWrong: { borderColor: game.red, backgroundColor: game.redSoft },
  cardHead: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  cardText: { flexShrink: 1, fontSize: 17, fontWeight: "600", color: game.ink },
  bold: { fontWeight: "900", fontSize: 17, color: game.ink },
  tag: { backgroundColor: game.sunSoft, borderColor: game.sun, borderWidth: 2, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { fontSize: 13, fontWeight: "900", color: game.sunInk },
  actions: { gap: 10, alignSelf: "stretch" },
  note: { fontSize: 14, fontWeight: "700", color: game.muted, textAlign: "center" },
});
