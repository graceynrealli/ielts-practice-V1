import { correctCourseAnswerText, courseAnswerText, isCourseAnswerRight, type CourseAnswer, type CourseQuestion } from "@ielts/shared";
import { BackIcon, CheckIcon, CloseIcon } from "../icons";

export const questionPrompt = (q: CourseQuestion): string => {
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

export const QuizReview = ({ questions, answers, onBack }: {
  questions: readonly CourseQuestion[]; answers: readonly CourseAnswer[]; onBack: () => void;
}) => (
  <>
    <div className="course-bar">
      <button type="button" className="course-icon-btn" aria-label="Về kết quả" onClick={onBack}><BackIcon /></button>
      <h1>Xem lại bài làm</h1>
    </div>
    <ol className="course-list">
      {questions.map((question, i) => {
        const answer = answers[i] ?? null;
        const right = isCourseAnswerRight(question, answer);
        return (
          <li key={i} className="card course-review">
            <span className={right ? "course-mark course-right" : "course-mark course-wrong"} role="img" aria-label={right ? "Đúng" : "Sai"}>
              {right ? <CheckIcon /> : <CloseIcon />}
            </span>
            <div>
              <p>{i + 1}. {questionPrompt(question)}</p>
              <p className="sub">
                {right ? courseAnswerText(question, answer) : `Bạn chọn: ${courseAnswerText(question, answer)} · Đáp án: ${correctCourseAnswerText(question)}`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  </>
);
