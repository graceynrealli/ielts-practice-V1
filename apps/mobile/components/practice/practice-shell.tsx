import {
  advance, check, correctAnswerText, explanationText, initialState, isPassed, isSupported, levelTally, nextLevel,
  resultFor, responseText, selfMark, skip, startRetry, timeLimitSeconds, timeUp,
  type Difficulty, type Exercise, type ItemResponse, type PracticeResult, type PracticeState,
} from "@ielts/shared";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "../text";
import {
  bubbleQuestion, continueLabel, lastAnswerWrong, moodFor, progressFraction, progressLabel, sheetTitle, sheetTone, verdictLabel,
} from "../../lib/practice-view";
import { useCountdown } from "../../lib/use-countdown";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { confirmLeave, useRunGuard } from "../../lib/use-run-guard";
import { InlineText } from "../inline-text";
import { game, radius } from "../theme";
import { Confetti } from "./confetti";
import { urgencyOf } from "./countdown";
import type { XpReceipt } from "../../lib/xp-view";
import { FeedbackSheet } from "./feedback-sheet";
import { GameButton } from "./game-button";
import { CountdownBar, GameProgress } from "./game-bars";
import { ItemInput } from "./item-input";
import { LevelIntro } from "./level-intro";
import { Mascot } from "./mascot";
import { QuestionStage, type Outcome } from "./question-stage";
import { ResultActions, ResultView } from "./result-view";

export interface FinishedRun {
  /** "full": the whole lesson (or its restart). "retry": only the wrong items again. */
  mode: "full" | "retry";
  results: readonly PracticeResult[];
  /** Results of the first full run, kept for the lesson score; null for a full run. */
  firstRun: readonly PracticeResult[] | null;
}

interface Props {
  /** Only the exercises of the chosen difficulty, in lesson order (`exercisesForDifficulty`). */
  exercises: readonly Exercise[];
  difficulty: Difficulty;
  /** XP of the run on the result screen: null while it is being saved. */
  xp: XpReceipt | null;
  /** "Chọn mức khác": back to the level picker. */
  onOtherLevel: () => void;
  /** true when the roadmap has a lesson after this one. */
  hasNext: boolean;
  onNext: () => void;
  onRoadmap: () => void;
  /** The close button at the top of a question ("Thoát về bài học"). */
  onExit?: () => void;
  /** Called once when the learner begins the first level. */
  onStart?: () => void;
  /** true from the first "Bắt đầu" until the result: the caller blocks swipe-back. Must be stable. */
  onRunningChange?: (running: boolean) => void;
  /** Called once each time a run ends. Saving results is wired by the caller. */
  onFinish?: (run: FinishedRun) => void;
}

/** Scroll area plus a footer that stays above the keyboard (the footer never scrolls away). */
function Frame({ children, footer, overlay }: { children: ReactNode; footer?: ReactNode; overlay?: ReactNode }) {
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
      {overlay}
    </KeyboardAvoidingView>
  );
}

export function PracticeShell({ exercises, difficulty, xp, onOtherLevel, hasNext, onNext, onRoadmap, onExit, onStart, onFinish, onRunningChange }: Props) {
  const reduceMotion = useReduceMotion();
  const { height: windowHeight } = useWindowDimensions();
  const [state, setState] = useState<PracticeState>(() => initialState(exercises));
  /** The first full run, kept while the learner retries wrong items (its score is not replaced). */
  const [firstRun, setFirstRun] = useState<PracticeState | null>(null);
  const [draft, setDraft] = useState<ItemResponse | null>(null);
  const [selfVerdict, setSelfVerdict] = useState<"right" | "wrong" | null>(null);
  const [round, setRound] = useState(0);
  /** Which level's intro the learner has already dismissed ("round:level"). */
  const [introDone, setIntroDone] = useState<string | null>(null);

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

  const exercise = exercises[state.levelIndex];
  const supported = exercise !== undefined && isSupported(exercise);
  const showIntro =
    exercise !== undefined && state.phase === "answering" && state.mode === "full" && state.itemIndex === 0 &&
    introDone !== `${round}:${state.levelIndex}`;
  const stageKey = `${round}:${state.levelIndex}:${state.itemIndex}:${state.cursor}`;
  const limit = exercise ? timeLimitSeconds(exercise.type) : null;
  /** The leave question is open: the countdown waits. */
  const [leaving, setLeaving] = useState(false);
  const answering = state.phase === "answering" && supported && !showIntro && !leaving;
  const running = state.phase !== "finished" && (state.mode === "retry" || state.results.length > 0 || introDone?.startsWith(`${round}:`) === true);
  const askExit = () => {
    setLeaving(true);
    confirmLeave(() => onExit?.(), () => setLeaving(false));
  };
  useRunGuard(running, askExit, onRunningChange);

  // The timeout reads the latest state and draft from a ref, so a stale closure can never grade an old item.
  const latest = useRef({ state, draft });
  latest.current = { state, draft };
  const clock = useCountdown({
    limit,
    resetKey: stageKey,
    running: answering && limit !== null,
    onExpire: () => setState((s) => timeUp(s, exercises, latest.current.draft)),
  });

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

  if (exercises.every((e) => e.items.length === 0)) {
    return (
      <Frame footer={<GameButton label="Về lộ trình" onPress={onRoadmap} />}>
        <Text style={styles.text}>Bài này chưa có câu hỏi nào.</Text>
      </Frame>
    );
  }

  if (state.phase === "finished") {
    const celebrate = state.mode === "full" && isPassed(state.results) && state.results.length > 0 && !reduceMotion;
    const actions = { exercises, state, firstRun, difficulty, xp, hasNext, onRetryWrong: retryWrong, onRestart: restart, onOtherLevel, onNext, onRoadmap };
    return (
      <Frame footer={<ResultActions {...actions} />} overlay={celebrate ? <Confetti /> : null}>
        <ResultView exercises={exercises} state={state} firstRun={firstRun} difficulty={difficulty} xp={xp} />
      </Frame>
    );
  }

  if (!exercise) return <Frame><Text style={styles.text}>Bài này chưa có bài tập.</Text></Frame>;

  if (state.phase === "level-done") {
    const { right, total } = levelTally(state, state.levelIndex);
    const last = state.levelIndex + 1 >= exercises.length;
    return (
      <Frame footer={<GameButton label={last ? "Xem kết quả" : "Sang cấp tiếp"} onPress={() => move(nextLevel(state, exercises))} />}>
        <View style={styles.center}>
          <Mascot mood="cheer" size={110} decorative />
          <Text style={styles.title} accessibilityRole="header">{exercise.title}</Text>
          <Text style={styles.score} accessibilityLiveRegion="polite">
            {total === 0 ? "Đã xong cấp này." : `Bạn đúng ${right}/${total} câu`}
          </Text>
        </View>
      </Frame>
    );
  }

  if (showIntro) {
    return (
      <Frame footer={<GameButton label="Bắt đầu" onPress={() => setIntroDone(`${round}:${state.levelIndex}`)} />}>
        <LevelIntro exercise={exercise} levelIndex={state.levelIndex} levelCount={exercises.length} />
      </Frame>
    );
  }

  const checked = state.phase === "checked";
  const result = resultFor(state, state.levelIndex, state.itemIndex);
  const retrying = state.mode === "retry";
  const count = exercise.items.length;
  const isLastItem = retrying ? state.cursor + 1 >= state.queue.length : state.itemIndex + 1 >= count;
  const openItem = exercise.type === "open" ? exercise.items[state.itemIndex] : undefined;
  const timedOut = result?.timedOut === true;
  const canSelfMark = checked && exercise.type === "translate" && result?.correct === false && !timedOut && selfVerdict !== "right";
  const needsSelfMark = canSelfMark && selfVerdict === null;
  const explanation = explanationText(exercise, state.itemIndex);
  const urgency = limit !== null && answering ? urgencyOf(clock.seconds) : null;
  const outcome: Outcome = !checked || !result ? null : timedOut ? "out" : result.correct === false ? "wrong" : result.correct ? "right" : null;
  const tone = result ? sheetTone(result) : "neutral";

  const footer = !supported ? (
    <GameButton label="Bỏ qua" onPress={() => move(skip(state, exercises))} />
  ) : checked ? null : (
    <GameButton
      label="Kiểm tra"
      disabled={draft === null}
      onPress={() => {
        if (draft) setState(check(state, exercises, draft));
      }}
    />
  );

  const sheetBody = result ? (
    <>
      <ScrollView style={{ maxHeight: Math.max(120, windowHeight * 0.34) }} contentContainerStyle={styles.sheetBody}>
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
                {timedOut ? (
                  responseText(exercise, state.itemIndex, result.response) !== "" &&
                  (result.response.type === "fill" || result.response.type === "translate" || result.response.type === "fix") ? (
                    <Text style={styles.text}>Bạn đang gõ (không được chấm): {responseText(exercise, state.itemIndex, result.response)}</Text>
                  ) : null
                ) : (
                  <Text style={styles.text}>Bạn trả lời: {responseText(exercise, state.itemIndex, result.response) || "(trống)"}</Text>
                )}
                <Text style={styles.text}>
                  {exercise.type === "translate" ? "Câu mẫu: " : "Đáp án đúng: "}
                  <Text style={styles.bold}>{correctAnswerText(exercise, state.itemIndex)}</Text>
                </Text>
              </>
            )}
            {explanation !== "" && <InlineText text={explanation} style={styles.text} />}
            {canSelfMark && (
              <View style={styles.selfMark}>
                <Text style={styles.text}>Câu của bạn có đúng ý với câu mẫu không?</Text>
                <GameButton
                  label="Đúng ý"
                  tone="plain"
                  onPress={() => {
                    setState(selfMark(state, exercises, true));
                    setSelfVerdict("right");
                  }}
                />
                <GameButton label="Chưa đúng ý" tone="plain" onPress={() => setSelfVerdict("wrong")} />
              </View>
            )}
          </>
        )}
      </ScrollView>
      <GameButton
        label={continueLabel(exercise.type, isLastItem, retrying)}
        tone={tone === "wrong" ? "red" : tone === "out" ? "sun" : "mint"}
        disabled={needsSelfMark}
        hint={needsSelfMark ? "Hãy chọn đúng ý hoặc chưa đúng ý trước" : undefined}
        onPress={() => move(advance(state, exercises))}
      />
    </>
  ) : null;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <View style={styles.top}>
        <Pressable style={styles.close} accessibilityRole="button" accessibilityLabel="Thoát, chọn lại mức" onPress={askExit}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <GameProgress fraction={progressFraction(state, exercises)} bad={lastAnswerWrong(state)} reduceMotion={reduceMotion} />
      </View>
      <Text style={styles.muted} accessibilityRole="header">{progressLabel(state, exercises)}</Text>
      <View style={styles.timerSlot}>
        {limit !== null && !checked && supported ? (
          <View style={styles.timerCard}>
            <CountdownBar seconds={clock.seconds} fraction={clock.fraction} reduceMotion={reduceMotion} />
          </View>
        ) : null}
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
      >
        <QuestionStage stageKey={stageKey} outcome={outcome} reduceMotion={reduceMotion}>
          <View style={styles.askRow}>
            {checked ? null : <Mascot mood={moodFor(result, urgency)} size={78} decorative />}
            <View style={styles.bubble}>
              <View style={styles.tail} />
              <Text style={styles.cap}>{exercise.title.toUpperCase()}</Text>
              <InlineText text={exercise.instruction} style={styles.instruction} />
            </View>
          </View>
          <InlineText text={bubbleQuestion(exercise, state.itemIndex)} style={styles.question} />
          {supported ? (
            <ItemInput
              key={stageKey}
              exercise={exercise}
              itemIndex={state.itemIndex}
              locked={checked}
              onChange={setDraft}
            />
          ) : (
            <Text style={styles.text}>Dạng bài này chưa được hỗ trợ. Bạn có thể bỏ qua câu này.</Text>
          )}
        </QuestionStage>
      </ScrollView>

      {checked && result ? (
        <FeedbackSheet tone={tone} mood={moodFor(result, null)} title={sheetTitle(result)} accessibilityLabel={verdictLabel(result)} reduceMotion={reduceMotion}>
          {sheetBody}
        </FeedbackSheet>
      ) : footer ? (
        <View style={styles.footer}>{footer}</View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: game.bg },
  content: { padding: 16, paddingBottom: 24, gap: 10 },
  footer: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16, backgroundColor: game.bg, gap: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingTop: 10 },
  close: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 24 },
  closeText: { fontSize: 24, fontWeight: "900", color: game.muted },
  timerSlot: { minHeight: 42, paddingHorizontal: 16, justifyContent: "center" },
  timerCard: {
    backgroundColor: game.card, borderWidth: 2, borderBottomWidth: 3, borderColor: game.line, borderRadius: radius.button,
    paddingHorizontal: 14, paddingTop: 8, paddingBottom: 0,
  },
  center: { alignItems: "center", gap: 12, paddingVertical: 16 },
  title: { fontSize: 24, fontWeight: "900", color: game.ink, textAlign: "center" },
  score: { fontSize: 24, fontWeight: "900", color: game.mintDark },
  text: { fontSize: 18, fontWeight: "600", color: game.ink },
  bold: { fontSize: 18, fontWeight: "900", color: game.ink },
  muted: { fontSize: 14, fontWeight: "800", color: game.muted, paddingHorizontal: 16 },
  askRow: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  bubble: {
    flex: 1, backgroundColor: game.card, borderWidth: 2, borderBottomWidth: 3, borderColor: game.line, borderRadius: radius.card + 4,
    paddingHorizontal: 16, paddingVertical: 12, gap: 4, marginBottom: 12,
  },
  tail: {
    position: "absolute", left: -8, bottom: 18, width: 14, height: 14, backgroundColor: game.card,
    borderLeftWidth: 2, borderBottomWidth: 2, borderColor: game.line, transform: [{ rotate: "45deg" }],
  },
  cap: { fontSize: 12, fontWeight: "900", letterSpacing: 1, color: game.skyDark },
  question: { fontSize: 28, lineHeight: 36, fontWeight: "800", color: game.ink },
  instruction: { fontSize: 17, fontWeight: "800", color: game.ink },
  sheetBody: { gap: 6, paddingBottom: 4 },
  selfMark: { gap: 8, marginTop: 4 },
});
