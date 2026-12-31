"use client";

import {
  COURSE_PASS_PERCENT, DIFFICULTY_LABEL,
  buildCourseQuiz, checkAnswer, correctCourseAnswerText, gradeCourseQuiz, initialQuiz, isCourseAnswerRight, isQuizDone,
  nextQuestion, questionIndex,
  type CourseAnswer, type CourseLesson, type CourseQuestion, type Difficulty,
} from "@ielts/shared";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { saveCourseQuiz } from "../../lib/course-client";
import { reportTotalXp } from "../../lib/use-activity";
import { SaveLine, type Save } from "./save-line";
import "./course.css";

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

const Question = ({ question, checked, answer, onCheck }: {
  question: CourseQuestion; checked: boolean; answer: CourseAnswer; onCheck: (answer: CourseAnswer) => void;
}) => {
  const [text, setText] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim()) onCheck(text);
  };
  return (
    <>
      <h2>{prompt(question)}</h2>
      {question.kind === "type_word" ? (
        <form onSubmit={submit} className="course-type">
          <input value={text} onChange={(e) => setText(e.target.value)} readOnly={checked} maxLength={80} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label="Câu trả lời" />
          {checked ? null : <button type="submit" className="btn" disabled={!text.trim()}>Kiểm tra</button>}
        </form>
      ) : (
        <div className="course-options">
          {choices(question).map((c) => (
            <button key={String(c.value)} type="button" className={checked && answer === c.value ? "chip chip-chosen" : "chip"} disabled={checked} onClick={() => onCheck(c.value)}>
              {c.label}
            </button>
          ))}
        </div>
      )}
      {checked ? (
        <p role="status" className={isCourseAnswerRight(question, answer) ? "course-right" : "course-wrong"}>
          {isCourseAnswerRight(question, answer) ? "Đúng rồi!" : `Chưa đúng. Đáp án: ${correctCourseAnswerText(question)}`}
        </p>
      ) : null}
    </>
  );
};

export const QuizScreen = ({ lesson, difficulty, seed, onAgain, onExit }: {
  lesson: CourseLesson; difficulty: Difficulty; seed: number; onAgain: () => void; onExit: () => void;
}) => {
  const questions = useMemo(() => buildCourseQuiz(lesson.cards, difficulty, seed), [lesson, difficulty, seed]);
  const [session, setSession] = useState(initialQuiz);
  const [save, setSave] = useState<Save>({ status: "saving" });
  const done = isQuizDone(session, questions.length);

  const send = useCallback(async () => {
    setSave({ status: "saving" });
    const result = await saveCourseQuiz(lesson.id, { version: lesson.version, difficulty, seed, answers: [...session.answers] });
    // The header chip shows the new total at once.
    if (result.status === "ok") reportTotalXp(result.data.totalXp);
    setSave(result.status === "ok" ? { status: "saved", xp: result.data.xpAwarded } : { status: result.status });
  }, [lesson, difficulty, seed, session.answers]);

  useEffect(() => {
    if (done) void send();
  }, [done, send]);

  if (done) {
    const grade = gradeCourseQuiz(questions, session.answers);
    return (
      <section className="card course-card">
        <h2>{grade.passed ? "Hoàn thành bài tập" : "Chưa đạt, thử lại nhé"}</h2>
        <p className="course-word">{grade.score}%</p>
        <p className="sub">{grade.right}/{grade.total} câu đúng · đạt từ {COURSE_PASS_PERCENT}%</p>
        {/* A failed run has nothing to report beyond a save that did not go through. */}
        {grade.passed || save.status !== "saved" ? <SaveLine save={save} onRetry={() => void send()} /> : null}
        <button type="button" className="btn btn-block" onClick={onExit}>Về bài học</button>
        <button type="button" className="btn btn-secondary btn-block" onClick={onAgain}>Làm lại</button>
      </section>
    );
  }

  const index = questionIndex(session);
  const question = questions[index];
  if (!question) return null;
  return (
    <>
      <button type="button" className="chip" onClick={onExit}>✕ Thoát</button>
      <p className="sub">{DIFFICULTY_LABEL[difficulty]} · {index + 1}/{questions.length}</p>
      <Question key={index} question={question} checked={session.checked} answer={session.answers[index] ?? null} onCheck={(a) => setSession((s) => checkAnswer(s, a))} />
      {session.checked ? <button type="button" className="btn btn-block" onClick={() => setSession(nextQuestion)}>Tiếp</button> : null}
    </>
  );
};
