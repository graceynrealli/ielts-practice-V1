"use client";

import { COURSE_POS_LABELS, allCardsOpened, flipCard, initialCards, moveCard, type CourseLesson } from "@ielts/shared";
import { useState } from "react";
import { speak } from "../../lib/speak";
import { SoundIcon } from "../icons";
import { StudyTopBar } from "./study-top-bar";
import "./course.css";

export const CardsScreen = ({ lesson, reversed, onDone }: { lesson: CourseLesson; reversed: boolean; onDone: () => void }) => {
  const [session, setSession] = useState(initialCards);
  const [help, setHelp] = useState(false);
  const card = lesson.cards[session.index];
  if (!card) return null;
  const total = lesson.cards.length;
  const face = (side: "front" | "back") => {
    const back = side === "back";
    // Reversed: the meaning is the front and the English word the back.
    const showWord = back === reversed;
    const hidden = back !== session.flipped;
    return (
      <section className={`card course-face course-face-${side}`} aria-hidden={hidden} inert={hidden}>
        <div className="course-flash-top">
          <span>{session.index + 1} / {total}</span>
          {/* Saying the word while only the meaning is shown would give the answer away. */}
          {showWord || back ? (
            <button type="button" className="course-speak" onClick={() => speak(card.word, true)} aria-label={`Nghe từ ${card.word}`}><SoundIcon /></button>
          ) : null}
        </div>
        <div className="course-flash-body">
          {showWord ? (
            <>
              <p className="course-word" lang="en">{card.word}</p>
              <p className="sub">/{card.ipa}/</p>
            </>
          ) : (
            <p className="course-word">{card.meaningVi}</p>
          )}
          {back ? (
            <>
              <p className="course-pos">{COURSE_POS_LABELS[card.pos]}</p>
              {card.noteVi ? <p>{card.noteVi}</p> : null}
              <ul className="course-examples">
                {card.examples.map((e) => <li key={e.en}><span lang="en">{e.en}</span><span className="sub">{e.vi}</span></li>)}
              </ul>
            </>
          ) : null}
        </div>
      </section>
    );
  };

  return (
    <>
      <StudyTopBar
        title={`${lesson.deckTitle} · Bài ${lesson.order}`}
        closeHref={`/course/${lesson.deckId}`}
        closeLabel="Thoát bài"
        right={<button type="button" className="course-icon-btn" aria-label="Hướng dẫn" aria-expanded={help} onClick={() => setHelp((v) => !v)}>?</button>}
      />
      {help ? <p role="note" className="course-note">Bấm vào thẻ hoặc nút Lật thẻ để xem nghĩa. Lật hết các thẻ để hoàn tất bài.</p> : null}
      <div className="thick" role="progressbar" aria-label="Thẻ đã mở" aria-valuemin={0} aria-valuemax={total} aria-valuenow={session.opened.length}>
        <i style={{ width: `${(session.opened.length / total) * 100}%` }} />
      </div>
      <div className="course-stack">
        {/* A new element per card: it starts on the front instead of turning back over the next answer. */}
        <div key={session.index} className="course-flip-in">
          {/* A tap anywhere on the card turns it; keyboard users have the "Lật thẻ" button below. */}
          <div
            className="course-flip"
            data-flipped={session.flipped}
            onClick={(event) => {
              // The speaker is a button on the card with its own job.
              if ((event.target as Element).closest("button")) return;
              // Selecting text to copy it also ends in a click.
              if (window.getSelection()?.toString()) return;
              setSession(flipCard);
            }}
          >
            {face("front")}
            {face("back")}
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {session.flipped ? "Mặt sau: " : "Mặt trước: "}
          {/* Without lang the English word is read with a Vietnamese voice. */}
          {session.flipped === reversed ? <span lang="en">{card.word}</span> : <span>{card.meaningVi}</span>}
        </p>
      </div>
      <p className="sub course-center">Đã mở {session.opened.length}/{total} thẻ</p>
      {allCardsOpened(session, total) ? <button type="button" className="btn btn-sun btn-block" onClick={onDone}>Hoàn tất bài</button> : null}
      <button type="button" className="btn btn-block" onClick={() => setSession(flipCard)}>Lật thẻ</button>
      <div className="course-pair">
        <button type="button" className="btn btn-secondary" disabled={session.index === 0} onClick={() => setSession((s) => moveCard(s, -1, total))}>Trước</button>
        <button type="button" className="btn btn-secondary" disabled={session.index === total - 1} onClick={() => setSession((s) => moveCard(s, 1, total))}>Sau</button>
      </div>
    </>
  );
};
