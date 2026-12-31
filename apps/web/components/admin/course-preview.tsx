"use client";

import { COURSE_POS_LABELS, COURSE_STATUS_LABELS, type AdminCourseLesson } from "@ielts/shared";
import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { CourseLessonEditor } from "./course-editor";
import { useCan } from "./admin-shell";

export const CoursePreview = ({ id }: { id: string }) => {
  const [lesson, setLesson] = useState<AdminCourseLesson | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const canEdit = useCan("vocab.edit");

  useEffect(() => {
    adminApi.courseLesson(id).then(setLesson, () => setFailed(true));
  }, [id]);

  if (failed) return <p className="empty">Không tải được bài này.</p>;
  if (!lesson) return <p className="empty">Đang tải…</p>;
  if (editing) {
    return (
      <CourseLessonEditor
        lesson={lesson}
        onDone={(saved) => {
          if (saved) setLesson(saved);
          setEditing(false);
        }}
      />
    );
  }
  // The newest content: what a publish would put in front of learners.
  const content = lesson.draft ?? lesson.published;
  return (
    <div>
      <p><Link href="/admin/course/decks">← Bộ thẻ từ</Link></p>
      <div className="adm-bar">
        <h1>{lesson.title}</h1>
        {canEdit ? <button type="button" className="btn btn-sun" onClick={() => setEditing(true)}>Sửa bài</button> : null}
      </div>
      <p className="muted">
        {COURSE_STATUS_LABELS[lesson.status]} · {lesson.cardCount} thẻ{lesson.draft ? " · đang xem bản nháp" : ""}
      </p>
      <div className="table-scroll">
        <table className="adm-table">
          <thead><tr><th>Từ</th><th>Nghĩa</th><th>Ghi chú và ví dụ</th></tr></thead>
          <tbody>
            {content?.cards.map((card) => (
              <tr key={`${card.word}-${card.pos}`}>
                <td><strong>{card.word}</strong><br />/{card.ipa}/<br /><span className="muted">{COURSE_POS_LABELS[card.pos]}</span></td>
                <td>{card.meaningVi}</td>
                <td>
                  {card.noteVi}
                  <ul>{card.examples.map((e) => <li key={e.en}>{e.en} <span className="muted">{e.vi}</span></li>)}</ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
