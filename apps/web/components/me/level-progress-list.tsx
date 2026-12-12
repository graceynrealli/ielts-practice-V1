import type { LevelProgress } from "@ielts/shared";
import { levelProgressLabel } from "../../lib/me-data";
import { LEVEL_LABELS } from "../../lib/tracks";

export const LevelProgressList = ({ items }: { items: readonly LevelProgress[] }) => (
  <div className="me-card">
    <h2>Tiến độ theo trình độ</h2>
    <ul className="me-levels">
      {items.map(({ level, completed, total }) => (
        <li key={level}>
          <span>{LEVEL_LABELS[level]}</span>
          <span className="badge">
            {levelProgressLabel(completed, total)}
            {total > 0 ? " bài hoàn thành" : ""}
          </span>
          {total > 0 ? <progress max={total} value={completed} aria-label={`${completed} trên ${total} bài`} /> : null}
        </li>
      ))}
    </ul>
  </div>
);
