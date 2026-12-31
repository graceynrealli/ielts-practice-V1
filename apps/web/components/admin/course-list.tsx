"use client";

import { COURSE_STATUS_LABELS, type AdminCourseDeck, type AdminCourseLessonRow } from "@ielts/shared";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminApi, Conflict } from "../../lib/admin-api";
import { downloadText } from "../../lib/download";
import { useCan } from "./admin-shell";
import { PageHeader } from "./page-header";

export const CourseList = () => {
  const canRead = useCan("vocab.read");
  const canEdit = useCan("vocab.edit");
  const canPublish = useCan("vocab.publish");
  const [decks, setDecks] = useState<AdminCourseDeck[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setDecks(await adminApi.courseDecks());
    } catch {
      setError("Không tải được danh sách.");
    }
  }, []);

  useEffect(() => {
    if (canRead) void load();
  }, [canRead, load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Conflict ? e.message : "Không làm được, hãy thử lại.");
    }
    // Always read again: a conflict means the list on screen is old.
    await load();
    setBusy(false);
  };

  const download = (deckId: string) =>
    run(async () => downloadText(`${deckId}.json`, `${JSON.stringify(await adminApi.courseExport(deckId), null, 2)}\n`));

  if (!canRead) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;

  const move = (lesson: AdminCourseLessonRow, to: "publish" | "hide") => run(() => adminApi.moveCourseLesson(lesson.id, to, lesson.rowVersion));

  return (
    <div>
      <PageHeader
        route="/admin/course"
        title="Khoá từ vựng"
        purpose="Bộ thẻ từ theo trình độ trong lộ trình."
        actions={
          canEdit ? (
            <>
              <Link className="btn btn-secondary" href="/admin/course/import">Nhập file</Link>
              <Link className="btn" href="/admin/course/new">Thêm bộ</Link>
            </>
          ) : null
        }
      />
      {error ? <p className="adm-error" role="alert">{error}</p> : null}
      {decks === null ? <p className="empty">Đang tải…</p> : null}
      {decks?.length === 0 ? <p className="empty">Chưa có bộ từ nào. Bấm “Thêm bộ” để soạn bằng tay, hoặc “Nhập file”.</p> : null}
      {decks?.map((deck) => (
        <section key={deck.id} className="adm-card">
          <div className="adm-bar">
            <h2>{deck.title} <span className="muted">· {deck.level}</span></h2>
            <div>
              {canEdit ? <><Link className="btn" href={`/admin/course/decks/${deck.id}/new`}>Thêm bài</Link>{" "}</> : null}
              <button type="button" className="btn" disabled={busy} onClick={() => void download(deck.id)}>Tải JSON</button>{" "}
              {canPublish && deck.lessons.some((l) => l.status === "draft" || l.status === "published_with_draft") ? (
                <button type="button" className="btn btn-sun" disabled={busy} onClick={() => void run(() => adminApi.publishCourseDeck(deck.id))}>
                  Xuất bản mọi bản nháp
                </button>
              ) : null}
            </div>
          </div>
          <div className="table-scroll">
            <table className="adm-table">
              <thead><tr><th>Bài</th><th>Số thẻ</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
              <tbody>
                {deck.lessons.map((lesson) => (
                  <tr key={lesson.id}>
                    <td><Link href={`/admin/course/lessons/${lesson.id}`}>{lesson.title}</Link></td>
                    <td>{lesson.cardCount}</td>
                    <td><span className={`adm-status adm-${lesson.status === "published" ? "published" : "draft"}`}>{COURSE_STATUS_LABELS[lesson.status]}</span></td>
                    <td>
                      {canPublish && lesson.status !== "published" ? (
                        <button type="button" className="btn" disabled={busy} onClick={() => void move(lesson, "publish")}>Xuất bản</button>
                      ) : null}{" "}
                      {canPublish && (lesson.status === "published" || lesson.status === "published_with_draft") ? (
                        <button type="button" className="btn" disabled={busy} onClick={() => void move(lesson, "hide")}>Ẩn</button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
};
