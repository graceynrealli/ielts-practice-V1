import { DIFFICULTY_LABEL, type ProgressEntry, type RoadmapLesson } from "@ielts/shared";
import Link from "next/link";
import type { CSSProperties, JSX } from "react";
import { nodeLabel, type NodeState } from "../lib/tracks";
import { BookIcon, CheckIcon, StarIcon } from "./icons";
import { Mascot } from "./practice/mascot";

const ICONS: Record<NodeState, () => JSX.Element> = { done: CheckIcon, current: StarIcon, learning: StarIcon, todo: BookIcon };

interface Props {
  lesson: RoadmapLesson;
  state: NodeState;
  /** Sideways shift in px so the path winds. */
  offset: number;
  /** Saved progress of the lesson, for the spoken status. */
  entry?: ProgressEntry;
  /** Best score of a completed lesson. */
  score?: number | null;
  /** Show the "BẮT ĐẦU" bubble and the cheering mascot (the current lesson, once progress is known). */
  pointer?: boolean;
}

/** One round node on the learning path. The whole node links to the lesson. */
export const LessonRow = ({ lesson, state, offset, score = null, entry, pointer = false }: Props) => {
  const Icon = ICONS[state];
  const highest = state === "done" ? (entry?.highestDifficulty ?? null) : null;
  return (
    <li className="node-wrap" style={{ "--dx": `${offset}px` } as CSSProperties} data-state={state}>
      {pointer ? <span className="start" aria-hidden="true">BẮT ĐẦU</span> : null}
      <Link className={`lnode ${state}`} href={`/lessons/${lesson.slug}`} aria-label={`${lesson.title}. ${nodeLabel(state, entry)}${highest ? `. Cấp cao nhất: ${DIFFICULTY_LABEL[highest]}` : ""}`}>
        <Icon />
      </Link>
      <span className="lname" aria-hidden="true">{lesson.title}</span>
      {highest ? <span className={`lv-badge lv-badge-${highest}`} aria-hidden="true">{DIFFICULTY_LABEL[highest]}</span> : null}
      {state === "done" && score != null ? <span className="best-score">Cao nhất: {score}%</span> : null}
      {pointer ? (
        <span className="node-mascot" aria-hidden="true">
          <Mascot mood="cheer" size={56} />
        </span>
      ) : null}
    </li>
  );
};
