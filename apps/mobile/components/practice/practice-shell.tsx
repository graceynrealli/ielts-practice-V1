import {
  advance, check, correctAnswerText, explanationText, initialState, isSupported, levelTally, nextLevel,
  resultFor, responseText, selfMark, skip, startRetry,
  type ItemResponse, type Lesson, type PracticeResult, type PracticeState,
} from "@ielts/shared";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { continueLabel, progressLabel, verdictLabel } from "../../lib/practice-view";
import { InlineText } from "../inline-text";
import { colors } from "../theme";
import { ItemInput } from "./item-input";
import { ResultView } from "./result-view";
import { Button } from "./ui";

export interface FinishedRun {
  /** "full": the whole lesson (or its restart). "retry": only the wrong items again. */
  mode: "full" | "retry";
  results: readonly PracticeResult[];
  /** Results of the first full run, kept for the lesson score; null for a full run. */
  firstRun: readonly PracticeResult[] | null;
}

interface Props {
  lesson: Lesson;
  /** true when the roadmap has a lesson after this one. */
  hasNext: boolean;
  onNext: () => void;
  onRoadmap: () => void;
  /** Called once when the learner begins the first level. */
  onStart?: () => void;
  /** Called once each time a run ends. Saving results is wired by the caller. */
  onFinish?: (run: FinishedRun) => void;
}

/** Scroll area plus a footer button that stays above the keyboard (the footer never scrolls away). */
function Frame({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
      >
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

export function PracticeShell({ lesson, hasNext, onNext, onRoadmap, onStart, onFinish }: Props) {
  const exercises = lesson.exercises;
  const [state, setState] = useState<PracticeState>(() => initialState(exercises));
  /** The first full run, kept while the learner retries wrong items (its score is not replaced). */
  const [firstRun, setFirstRun] = useState<PracticeState | null>(null);
  const [draft, setDraft] = useState<ItemResponse | null>(null);
  const [selfVerdict, setSelfVerdict] = useState<"right" | "wrong" | null>(null);
  const [round, setRound] = useState(0);

  // Callbacks live in a ref so a new function identity never re-fires them.
  const callbacks = useRef({ onStart, onFinish });
  callbacks.current = { onStart, onFinish };
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    callbacks.current.onStart?.();
  }, []);
  const reportedRound = useRef(-1);
  useEffect(() => {
    if (state.phase !== "finished" || state.results.length === 0 || reportedRound.current === round) return;
    reportedRound.current = round;
    callbacks.current.onFinish?.({
      mode: state.mode,
      results: state.results,
      firstRun: state.mode === "retry" ? (firstRun?.results ?? null) : null,
    });
  }, [state, round, firstRun]);

  const move = (next: PracticeState) => {
    setState(next);
    setDraft(null);
    setSelfVerdict(null);
  };
  const restart = () => {
    setFirstRun(null);
    move(initialState(exercises));
    setRound((r) => r + 1);
  };
  const retryWrong = () => {
    const next = startRetry(state);
    if (next === state) return;
    setFirstRun((prev) => prev ?? state);
    move(next);
    setRound((r) => r + 1);
  };

  const exercise = exercises[state.levelIndex];

  if (exercises.every((e) => e.items.length === 0)) {
    return (
      <Frame footer={<Button label="Về lộ trình" onPress={onRoadmap} />}>
        <Text style={styles.text}>Bài này chưa có câu hỏi nào.</Text>
      </Frame>
    );
  }

  if (state.phase === "finished") {
    return (
      <Frame>
        <ResultView
          exercises={exercises}
          state={state}
          firstRun={firstRun}
          hasNext={hasNext}
          onRetryWrong={retryWrong}
          onRestart={restart}
          onNext={onNext}
          onRoadmap={onRoadmap}
        />
      </Frame>
    );
  }

  if (!exercise) return <Frame><Text style={styles.text}>Bài này chưa có bài tập.</Text></Frame>;

  if (state.phase === "level-done") {
    const { right, total } = levelTally(state, state.levelIndex);
    const last = state.levelIndex + 1 >= exercises.length;
    return (
      <Frame footer={<Button label={last ? "Xem kết quả" : "Sang cấp tiếp"} onPress={() => move(nextLevel(state, exercises))} />}>
        <Text style={styles.title} accessibilityRole="header">{exercise.title}</Text>
        <Text style={styles.score} accessibilityLiveRegion="polite">
          {total === 0 ? "Đã xong cấp này." : `Bạn đúng ${right}/${total} câu`}
        </Text>
      </Frame>
    );
  }

  const supported = isSupported(exercise);
  const checked = state.phase === "checked";
  const result = resultFor(state, state.levelIndex, state.itemIndex);
  const retrying = state.mode === "retry";
  const count = exercise.items.length;
  const isLastItem = retrying ? state.cursor + 1 >= state.queue.length : state.itemIndex + 1 >= count;
  const openItem = exercise.type === "open" ? exercise.items[state.itemIndex] : undefined;
  const needsSelfMark = checked && exercise.type === "translate" && result?.correct === false && selfVerdict === null;
  const explanation = explanationText(exercise, state.itemIndex);

  const footer = !supported ? (
    <Button label="Bỏ qua" onPress={() => move(skip(state, exercises))} />
  ) : checked ? (
    <Button
      label={continueLabel(exercise.type, isLastItem, retrying)}
      disabled={needsSelfMark}
      hint={needsSelfMark ? "Hãy chọn đúng ý hoặc chưa đúng ý trước" : undefined}
      onPress={() => move(advance(state, exercises))}
    />
  ) : (
    <Button
      label="Kiểm tra"
      disabled={draft === null}
      onPress={() => {
        if (draft) setState(check(state, exercises, draft));
      }}
    />
  );

  return (
    <Frame footer={footer}>
      <Text style={styles.muted}>{progressLabel(state, exercises)}</Text>
      <Text style={styles.title} accessibilityRole="header">{exercise.title}</Text>
      <InlineText text={exercise.instruction} style={styles.text} />

      <View style={styles.question}>
        {supported ? (
          <ItemInput
            key={`${round}:${state.levelIndex}:${state.itemIndex}`}
            exercise={exercise}
            itemIndex={state.itemIndex}
            locked={checked}
            onChange={setDraft}
          />
        ) : (
          <Text style={styles.text}>Dạng bài này chưa được hỗ trợ. Bạn có thể bỏ qua câu này.</Text>
        )}
      </View>

      {checked && result && (
        <View
          style={[styles.feedback, result.correct === false ? styles.wrong : styles.right]}
          accessibilityLiveRegion="polite"
          accessible
          accessibilityLabel={verdictLabel(result)}
        >
          <Text style={styles.verdict}>{verdictLabel(result)}</Text>
          {openItem ? (
            <>
              <InlineText text={`Tiêu chí: ${openItem.rubric}`} style={styles.text} />
              {openItem.sample ? <Text style={styles.text}>Bài mẫu: <Text style={styles.bold}>{openItem.sample}</Text></Text> : null}
              <Text style={styles.muted}>Hãy so câu của bạn với bài mẫu rồi bấm "Mình đã đối chiếu".</Text>
            </>
          ) : (
            <>
              {!result.correct && (
                <>
                  <Text style={styles.text}>Bạn trả lời: {responseText(exercise, state.itemIndex, result.response) || "(trống)"}</Text>
                  <Text style={styles.text}>
                    {exercise.type === "translate" ? "Câu mẫu: " : "Đáp án đúng: "}
                    <Text style={styles.bold}>{correctAnswerText(exercise, state.itemIndex)}</Text>
                  </Text>
                </>
              )}
              {explanation !== "" && <InlineText text={explanation} style={styles.text} />}
              {exercise.type === "translate" && result.correct === false && selfVerdict !== "right" && (
                <View style={styles.selfMark}>
                  <Text style={styles.text}>Câu của bạn có đúng ý với câu mẫu không?</Text>
                  <Button
                    label="Đúng ý"
                    secondary
                    onPress={() => {
                      setState(selfMark(state, exercises, true));
                      setSelfVerdict("right");
                    }}
                  />
                  <Button label="Chưa đúng ý" secondary onPress={() => setSelfVerdict("wrong")} />
                </View>
              )}
            </>
          )}
        </View>
      )}
    </Frame>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 24, gap: 8 },
  footer: { padding: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  score: { fontSize: 22, fontWeight: "700", color: colors.primary },
  text: { fontSize: 18, color: colors.text },
  bold: { fontSize: 18, fontWeight: "700", color: colors.text },
  muted: { fontSize: 16, color: colors.muted },
  question: { marginTop: 8 },
  feedback: { borderWidth: 2, borderRadius: 8, padding: 12, gap: 6, marginTop: 8 },
  right: { borderColor: colors.primary, backgroundColor: colors.tipBg },
  wrong: { borderColor: colors.error, backgroundColor: colors.warnBg },
  verdict: { fontSize: 20, fontWeight: "700", color: colors.text },
  selfMark: { gap: 8, marginTop: 4 },
});
