import {
  correctAnswerText, explanationText, isPassed, promptText, responseText, scoreOf, wrongResults,
} from "@ielts/shared";
import { DIFFICULTY_LABEL, type Difficulty, type Exercise, type PracticeState } from "@ielts/shared";
import { StyleSheet, View } from "react-native";
import { Text } from "../text";
import { RESULT_BUTTON_LABEL, resultButtons, verdictText, type ResultButton } from "../../lib/difficulty-view";
import { scoreLine, timedOutCount } from "../../lib/practice-view";
import { xpLine, type XpReceipt } from "../../lib/xp-view";
import { InlineText } from "../inline-text";
import { game, radius } from "../theme";
import { GameButton } from "./game-button";
import { Mascot } from "./mascot";

interface Props {
  exercises: readonly Exercise[];
  state: PracticeState;
  /** Results of the first full run, when `state` is a retry of it. */
  firstRun: PracticeState | null;
  /** The difficulty that was run. */
  difficulty: Difficulty;
  /** XP of this run; null while it is being saved. */
  xp: XpReceipt | null;
}

/** The first full run decides the lesson; a retry never changes that verdict. */
const lessonPassed = (state: PracticeState, firstRun: PracticeState | null): boolean =>
  isPassed(state.mode === "retry" && firstRun ? firstRun.results : state.results);

export function ResultView({ exercises, state, firstRun, difficulty, xp }: Props) {
  const wrong = wrongResults(state);
  const retrying = state.mode === "retry";
  const passed = isPassed(state.results);
  const score = scoreOf(state.results);
  const graded = state.results.filter((r) => r.correct !== null);
  const right = graded.filter((r) => r.correct === true).length;
  const timedOut = timedOutCount(state.results);
  const xpText = xpLine({ passed, retry: retrying }, xp);
  return (
    <View style={styles.box}>
      <View style={[styles.halo, passed ? styles.haloPass : styles.haloFail]}><Mascot mood={passed ? "cheer" : "sad"} size={120} /></View>
      <Text style={styles.title} accessibilityRole="header">
        {retrying ? "Kết quả làm lại câu sai" : passed ? `Xong mức ${DIFFICULTY_LABEL[difficulty]}!` : "Gần được rồi!"}
      </Text>
      {!retrying && (
        <View style={[styles.pill, passed ? styles.pass : styles.fail]} accessibilityLiveRegion="polite">
          <Text style={[styles.pillText, { color: passed ? game.mintInk : game.redInk }]}>
            {`${passed ? "✓" : "✗"} ${verdictText(difficulty, passed)}`}
          </Text>
        </View>
      )}
      {xpText && (
        <View
          style={[styles.xpLine, xpText.gain && styles.xpGain]}
          accessible
          accessibilityLabel={xpText.accessibilityLabel}
          accessibilityLiveRegion="polite"
        >
          <Text style={[styles.xpText, xpText.gain && styles.xpTextGain]}>{xpText.text}</Text>
        </View>
      )}
      <View style={styles.stats}>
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
      {!retrying && !passed && <Text style={styles.sub}>Chưa đạt, chưa tính hoàn thành lần này. Làm lại mức này để đạt nhé.</Text>}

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
  /** "Làm lại mức này": the whole difficulty again. */
  onRestart: () => void;
  onOtherLevel: () => void;
  onNext: () => void;
  onRoadmap: () => void;
}

/** Buttons under the result, in the order of AC10 (see `resultButtons`). The main one is first and filled. */
export function ResultActions({ state, firstRun, hasNext, onRetryWrong, onRestart, onOtherLevel, onNext, onRoadmap }: ActionProps) {
  const hasWrong = wrongResults(state).length > 0;
  const passed = lessonPassed(state, firstRun);
  const press: Record<ResultButton, () => void> = {
    "retry-level": onRestart,
    "retry-wrong": onRetryWrong,
    "other-level": onOtherLevel,
    next: onNext,
    roadmap: onRoadmap,
  };
  const buttons = resultButtons({ passed, hasWrong, hasNext });
  return (
    <View style={styles.actions}>
      {buttons.map((button, index) => (
        <GameButton key={button} label={RESULT_BUTTON_LABEL[button]} tone={index === 0 ? "mint" : "plain"} onPress={press[button]} />
      ))}
      {!passed && hasWrong && <Text style={styles.note}>Làm lại câu sai chỉ để ôn, không tính điểm.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12, alignItems: "center" },
  title: { fontSize: 28, lineHeight: 36, fontWeight: "800", color: game.ink, textAlign: "center" },
  pill: { paddingHorizontal: 18, paddingVertical: 6, borderRadius: 999 },
  pass: { backgroundColor: game.mintSoft },
  fail: { backgroundColor: game.redSoft },
  pillText: { fontSize: 16, fontWeight: "900" },
  xpLine: { paddingHorizontal: 18, paddingVertical: 6, borderRadius: 999, minHeight: 36, justifyContent: "center" },
  xpGain: { backgroundColor: game.sunSoft, borderWidth: 2, borderColor: game.sun },
  xpText: { fontSize: 16, fontWeight: "800", color: game.muted, textAlign: "center" },
  xpTextGain: { fontSize: 24, fontWeight: "900", color: game.sunInk },
  halo: { width: 160, height: 160, borderRadius: 80, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  haloPass: { backgroundColor: game.mintSoft, borderColor: game.line },
  haloFail: { backgroundColor: game.redSoft, borderColor: game.line },
  stats: { flexDirection: "row", gap: 12, alignSelf: "stretch" },
  stat: {
    flex: 1, alignItems: "center", gap: 6, paddingVertical: 14, paddingHorizontal: 6, borderWidth: 2, borderBottomWidth: 4,
    borderColor: game.line, borderRadius: radius.button, backgroundColor: game.card,
  },
  statHead: {
    fontSize: 12, fontWeight: "900", letterSpacing: 1, color: "#ffffff", textAlign: "center", paddingVertical: 3, paddingHorizontal: 10,
    borderRadius: 999, overflow: "hidden",
  },
  statValue: { fontSize: 26, fontWeight: "900", color: game.ink, textAlign: "center" },
  sub: { fontSize: 16, fontWeight: "700", color: game.muted, textAlign: "center" },
  list: { alignSelf: "stretch", gap: 8 },
  heading: { fontSize: 20, fontWeight: "900", color: game.ink },
  card: { borderWidth: 2, borderBottomWidth: 4, borderRadius: radius.button, padding: 12, gap: 4, alignSelf: "stretch" },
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
