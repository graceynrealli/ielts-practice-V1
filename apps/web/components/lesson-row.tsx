import type { RoadmapLesson } from "@ielts/shared";
import Link from "next/link";
import type { CSSProperties, JSX } from "react";
import { STATUS_LABELS, type NodeState } from "../lib/tracks";
import { BookIcon, CheckIcon, StarIcon } from "./icons";
import { Mascot } from "./practice/mascot";

const ICONS: Record<NodeState, () => JSX.Element> = { done: CheckIcon, current: StarIcon, todo: BookIcon };
const SR_STATUS: Record<NodeState, string> = {
  done: STATUS_LABELS.completed,
  current: STATUS_LABELS.in_progress,
  todo: STATUS_LABELS.not_started,
};

interface Props {
  lesson: RoadmapLesson;
  state: NodeState;
  /** Sideways shift in px so the path winds. */
  offset: number;
  /** Best score of a completed lesson. */
  score?: number | null;
  /** Show the "BẮT ĐẦU" bubble and the cheering mascot (the current lesson, once progress is known). */
  pointer?: boolean;
}

/** One round node on the learning path. The whole node links to the lesson. */
export const LessonRow = ({ lesson, state, offset, score = null, pointer = false }: Props) => {
  const Icon = ICONS[state];
  return (
    <li className="node-wrap" style={{ "--dx": `${offset}px` } as CSSProperties} data-state={state}>
      {pointer ? <span className="start" aria-hidden="true">BẮT ĐẦU</span> : null}
      <Link className={`lnode ${state}`} href={`/lessons/${lesson.slug}`} aria-label={`${lesson.title}. ${SR_STATUS[state]}`}>
        <Icon />
      </Link>
      <span className="lname" aria-hidden="true">{lesson.title}</span>
      {state === "done" && score != null ? <span className="best-score">Cao nhất: {score}%</span> : null}
      {pointer ? (
        <span className="node-mascot" aria-hidden="true">
          <Mascot mood="cheer" size={56} />
        </span>
      ) : null}
    </li>
  );
};
