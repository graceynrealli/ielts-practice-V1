import { weekActivity } from "../lib/week";
import { CheckIcon } from "./icons";
import "./roadmap.css";

/** Seven dots for this week (Monday first); a flame on days with at least one attempt. */
export const WeekDots = ({ dates, now, tzOffsetMinutes }: { dates: readonly string[]; now: Date; tzOffsetMinutes: number }) => (
  <ul className="week" aria-label="Các ngày học trong tuần này">
    {weekActivity(dates, now, tzOffsetMinutes).map((day) => (
      <li key={day.label} className={day.today ? "week-today" : undefined}>
        <span aria-hidden="true">{day.label}</span>
        <i className={day.active ? "d" : ""} aria-hidden="true">{day.active ? <CheckIcon /> : null}</i>
        <span className="sr-only">{`${day.label}${day.today ? " (hôm nay)" : ""}: ${day.active ? "có học" : "chưa học"}`}</span>
      </li>
    ))}
  </ul>
);
