import { levelProgressLabel, type LevelProgress } from "@ielts/shared";
import { LEVEL_LABELS } from "../../lib/tracks";

export const LevelProgressList = ({ items }: { items: readonly LevelProgress[] }) => (
  <section className="card me-card">
    <h2>Tiến độ theo trình độ</h2>
    <ul className="me-levels">
      {items.map(({ level, completed, total }) => (
        <li key={level}>
          <span className="me-level-name">{LEVEL_LABELS[level]}</span>
          <span className="sub">
            {levelProgressLabel(completed, total)}
            {total > 0 ? " bài hoàn thành" : ""}
          </span>
          {total > 0 ? (
            <div
              className="thick"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={completed}
              aria-valuetext={`${completed} / ${total} bài`}
              aria-label={`${completed} trên ${total} bài`}
            >
              <i style={{ width: `${Math.round((completed / total) * 100)}%` }} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  </section>
);
