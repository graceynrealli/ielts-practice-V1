import type { CourseDeckSummary } from "@ielts/shared";
import Link from "next/link";
import "./course.css";

export const DeckList = ({ decks }: { decks: readonly CourseDeckSummary[] }) => (
  <ul className="course-list" aria-label="Các bộ từ vựng">
    {decks.map((deck) => (
      <li key={deck.id}>
        <Link className="card course-row" href={`/course/${deck.id}`}>
          <span className="course-badge" aria-hidden="true">{deck.level}</span>
          <span>
            <strong>{deck.title}</strong>
            <span className="sub">{deck.cardCount} thẻ · {deck.lessonCount} bài</span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);
