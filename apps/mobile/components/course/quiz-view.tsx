import {
  COURSE_PASS_PERCENT, DIFFICULTY_LABEL, buildCourseQuiz, checkAnswer, correctCourseAnswerText, gradeCourseQuiz, initialQuiz,
  isCourseAnswerRight, isQuizDone, nextQuestion, questionIndex,
  type CourseAnswer, type CourseLesson, type CourseQuestion, type Difficulty,
} from "@ielts/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TextInput } from "react-native";
import { saveCourseQuiz, type CourseDeps } from "../../lib/course-progress";
import { GameCard } from "../game/card";
import { GameButton } from "../practice/game-button";
import { Text } from "../text";
import { SaveLine, type SaveState } from "./save-line";
import { course } from "./ui";

const prompt = (q: CourseQuestion): string => {
  switch (q.kind) {
    case "true_false":
      return `“${q.word}” có nghĩa là “${q.shownMeaning}”. Đúng hay sai?`;
    case "choose_meaning":
      return `“${q.word}” nghĩa là gì?`;
    case "choose_word":
      return `Từ nào có nghĩa “${q.meaningVi}”?`;
    case "type_word":
      return `Viết từ tiếng Anh có nghĩa “${q.meaningVi}” (/${q.ipa}/)`;
  }
};

const choices = (q: CourseQuestion): { label: string; value: CourseAnswer }[] => {
  if (q.kind === "true_false") return [{ label: "Đúng", value: true }, { label: "Sai", value: false }];
  return q.kind === "type_word" ? [] : q.options.map((label, value) => ({ label, value }));
};

function Question({ question, checked, answer, onCheck }: {
  question: CourseQuestion; checked: boolean; answer: CourseAnswer; onCheck: (answer: CourseAnswer) => void;
}) {
  const [text, setText] = useState("");
  const right = checked && isCourseAnswerRight(question, answer);
  return (
    <>
      <Text style={course.title} accessibilityRole="header">{prompt(question)}</Text>
      {question.kind === "type_word" ? (
        <>
          <TextInput
            style={course.input}
            value={text}
            onChangeText={setText}
            editable={!checked}
            maxLength={80}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Câu trả lời"
            onSubmitEditing={() => text.trim() && onCheck(text)}
          />
          {!checked && <GameButton label="Kiểm tra" disabled={!text.trim()} onPress={() => onCheck(text)} />}
        </>
      ) : (
        choices(question).map((c) => (
          <GameButton key={String(c.value)} label={c.label} tone={checked && answer === c.value ? "sky" : "plain"} disabled={checked && answer !== c.value} onPress={() => !checked && onCheck(c.value)} />
        ))
      )}
      {checked && (
        <GameCard tone={right ? "mint" : "red"}>
          <Text style={course.text} accessibilityLiveRegion="polite">{right ? "Đúng rồi!" : `Chưa đúng. Đáp án: ${correctCourseAnswerText(question)}`}</Text>
        </GameCard>
      )}
    </>
  );
}

export function QuizView({ lesson, difficulty, seed, deps, onAgain, onExit, onReload }: {
  lesson: CourseLesson; difficulty: Difficulty; seed: number; deps: () => CourseDeps; onAgain: () => void; onExit: () => void; onReload: () => void;
}) {
  const questions = useMemo(() => buildCourseQuiz(lesson.cards, difficulty, seed), [lesson, difficulty, seed]);
  const [session, setSession] = useState(initialQuiz);
  const [save, setSave] = useState<SaveState>({ status: "saving" });
  const done = isQuizDone(session, questions.length);
  const grade = gradeCourseQuiz(questions, session.answers);

  const send = useCallback(async () => {
    setSave({ status: "saving" });
    const submit = { version: lesson.version, difficulty, seed, answers: [...session.answers] };
    setSave(await saveCourseQuiz(deps(), lesson.id, submit, gradeCourseQuiz(questions, session.answers).passed));
  }, [lesson, difficulty, seed, session.answers, questions, deps]);

  useEffect(() => {
    if (done) void send();
  }, [done, send]);

  if (done) {
    return (
      <>
        <GameCard style={course.center}>
          <Text style={course.title}>{grade.passed ? "Hoàn thành bài tập" : "Chưa đạt, thử lại nhé"}</Text>
          <Text style={course.word}>{grade.score}%</Text>
          <Text style={course.sub}>{grade.right}/{grade.total} câu đúng · đạt từ {COURSE_PASS_PERCENT}%</Text>
          {(grade.passed || save.status === "failed" || save.status === "stale") && <SaveLine save={save} onRetry={() => void send()} onReload={onReload} />}
        </GameCard>
        <GameButton label="Về bài học" onPress={onExit} />
        <GameButton label="Làm lại" tone="plain" onPress={onAgain} />
      </>
    );
  }

  const index = questionIndex(session);
  const question = questions[index];
  if (!question) return null;
  return (
    <>
      <GameButton label="Thoát" tone="ghost" small onPress={onExit} />
      <Text style={course.sub}>{DIFFICULTY_LABEL[difficulty]} · {index + 1}/{questions.length}</Text>
      <Question key={index} question={question} checked={session.checked} answer={session.answers[index] ?? null} onCheck={(a) => setSession((s) => checkAnswer(s, a))} />
      {session.checked && <GameButton label="Tiếp" onPress={() => setSession(nextQuestion)} />}
    </>
  );
}
