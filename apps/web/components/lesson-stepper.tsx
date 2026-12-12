import { stepStatus, type LessonStep, type StepState } from "../lib/lesson-steps";

interface Props {
  steps: readonly LessonStep[];
  state: StepState;
  onSelect: (index: number) => void;
}

/** Pill stepper: done has a check, the current one is yellow, the rest are grey. Every pill is clickable. */
export const LessonStepper = ({ steps, state, onSelect }: Props) => (
  <ol className="segs" aria-label="Các phần của bài">
    {steps.map((step, index) => {
      const status = stepStatus(state, index);
      return (
        <li key={step.id}>
          <button
            type="button"
            className={`seg ${status === "todo" ? "" : status === "done" ? "done" : "on"}`.trim()}
            aria-current={status === "current" ? "step" : undefined}
            onClick={() => onSelect(index)}
          >
            <i aria-hidden="true">{status === "done" ? "✓" : index + 1}</i>
            <span>{step.title}</span>
            {status === "done" ? <span className="sr-only"> (đã đọc)</span> : null}
          </button>
        </li>
      );
    })}
  </ol>
);
