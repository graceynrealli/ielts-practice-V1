"use client";

import {
  DIFFICULTY_LABEL,
  buildCourseQuiz, checkAnswer, correctCourseAnswerText, gradeCourseQuiz, initialQuiz, isCourseAnswerRight, isQuizDone,
  nextQuestion, questionIndex,
  type CourseAnswer, type CourseLesson, type CourseQuestion, type Difficulty,
} from "@ielts/shared";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { saveCourseQuiz } from "../../lib/course-client";
import { refreshActivity, reportTotalXp } from "../../lib/use-activity";
import { QuizResult } from "./quiz-result";
import { questionPrompt, QuizReview } from "./quiz-review";
import type { Save } from "./save-line";
import { StudyTopBar } from "./study-top-bar";
import "./course.css";

const choices = (q: CourseQuestion): { label: string; value: CourseAnswer }[] => {
  if (q.kind === "true_false") return [{ label: "Đúng", value: true }, { label: "Sai", value: false }];
  return q.kind === "type_word" ? [] : q.options.map((label, value) => ({ label, value }));
};

const LETTERS = ["A", "B", "C", "D"];

/** After checking, the right option is green and a wrong choice red. */
const optionClass = (question: CourseQuestion, value: CourseAnswer, answer: CourseAnswer, checked: boolean): string => {
  if (!checked) return "course-option";
  if (isCourseAnswerRight(question, value)) return "course-option course-right";
  return answer === value ? "course-option course-wrong" : "course-option";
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
      <h2>{questionPrompt(question)}</h2>
      {question.kind === "type_word" ? (
        <form onSubmit={submit} className="course-type">
          <input value={text} onChange={(e) => setText(e.target.value)} readOnly={checked} maxLength={80} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label="Câu trả lời" />
          {checked ? null : <button type="submit" className="btn" disabled={!text.trim()}>Kiểm tra</button>}
        </form>
      ) : (
        <div className="course-options">
          {choices(question).map((c, i) => (
            <button key={String(c.value)} type="button" className={optionClass(question, c.value, answer, checked)} disabled={checked} onClick={() => onCheck(c.value)}>
              <span className="course-letter" aria-hidden="true">{LETTERS[i]}</span>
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

export const QuizScreen = ({ lesson, difficulty, seed, onAgain }: {
  lesson: CourseLesson; difficulty: Difficulty; seed: number; onAgain: () => void;
}) => {
  const questions = useMemo(() => buildCourseQuiz(lesson.cards, difficulty, seed), [lesson, difficulty, seed]);
  const [session, setSession] = useState(initialQuiz);
  const [save, setSave] = useState<Save>({ status: "saving" });
  const [reviewing, setReviewing] = useState(false);
  const done = isQuizDone(session, questions.length);

  const send = useCallback(async () => {
    setSave({ status: "saving" });
    const result = await saveCourseQuiz(lesson.id, { version: lesson.version, difficulty, seed, answers: [...session.answers] });
    // The header chip shows the new total at once.
    if (result.status === "ok") {
      reportTotalXp(result.data.totalXp);
      refreshActivity(); // streak and counts
    }
    setSave(result.status === "ok" ? { status: "saved", xp: result.data.xpAwarded } : { status: result.status });
  }, [lesson, difficulty, seed, session.answers]);

  useEffect(() => {
    if (done) void send();
  }, [done, send]);

  if (done && reviewing) return <QuizReview questions={questions} answers={session.answers} onBack={() => setReviewing(false)} />;

  const title = `${lesson.deckTitle} · Bài ${lesson.order}`;
  const top = <StudyTopBar title={title} closeHref={`/course/${lesson.deckId}`} closeLabel="Thoát bài tập" />;
  if (done) {
    return (
      <>
        {top}
        <QuizResult grade={gradeCourseQuiz(questions, session.answers)} save={save} deckId={lesson.deckId}
          onAgain={onAgain} onReview={() => setReviewing(true)} onRetry={() => void send()} />
      </>
    );
  }

  const index = questionIndex(session);
  const question = questions[index];
  if (!question) return null;
  return (
    <>
      {top}
      <p className="sub">{DIFFICULTY_LABEL[difficulty]} · {index + 1}/{questions.length}</p>
      <div className="thick" role="progressbar" aria-label="Tiến độ bài tập" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={session.answers.length}>
        <i style={{ width: `${(session.answers.length / questions.length) * 100}%` }} />
      </div>
      <Question key={index} question={question} checked={session.checked} answer={session.answers[index] ?? null} onCheck={(a) => setSession((s) => checkAnswer(s, a))} />
      {session.checked ? <button type="button" className="btn btn-block" onClick={() => setSession(nextQuestion)}>Tiếp</button> : null}
    </>
  );
};
