"use client";

import { COURSE_STATUS_LABELS, levelSchema, type AdminCourseDeck, type AdminCourseLessonRow } from "@ielts/shared";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminApi, Conflict } from "../../lib/admin-api";
import { downloadText } from "../../lib/download";
import { useCan } from "./admin-shell";
import { NoMatch, Pager, paginate, SelectFilter, useListParams } from "./list-controls";
import { PageHeader } from "./page-header";

const DECKS_PER_PAGE = 10;
const FILTERS = { q: "", level: "", status: "" };
const LEVEL_OPTIONS = levelSchema.options.map((level) => [level, level] as const);

/** A deck whose name matches the search keeps all its lessons; otherwise only the matching ones stay. */
const filterDecks = (decks: readonly AdminCourseDeck[], { q, level, status }: typeof FILTERS): AdminCourseDeck[] => {
  const needle = q.trim().toLowerCase();
  const has = (text: string) => text.toLowerCase().includes(needle);
  return decks
    .filter((deck) => level === "" || deck.level === level)
    .flatMap((deck) => {
      if (needle === "" && status === "") return [deck];
      const lessons = deck.lessons.filter((l) => (status === "" || l.status === status) && (needle === "" || has(deck.title) || has(l.title)));
      return lessons.length > 0 || (status === "" && has(deck.title)) ? [{ ...deck, lessons }] : [];
    });
};

export const CourseList = () => {
  const canRead = useCan("vocab.read");
  const canEdit = useCan("vocab.edit");
  const canPublish = useCan("vocab.publish");
  const [decks, setDecks] = useState<AdminCourseDeck[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const params = useListParams(FILTERS);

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

  const found = filterDecks(decks ?? [], params.values);
  const shown = paginate(found, params.page, DECKS_PER_PAGE);

  if (!canRead) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;

  const move = (lesson: AdminCourseLessonRow, to: "submit" | "publish" | "hide") => run(() => adminApi.moveCourseLesson(lesson.id, to, lesson.rowVersion));

  return (
    <div>
      <PageHeader
        route="/admin/course/decks"
        title="Bộ thẻ từ"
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
      {decks && decks.length > 0 ? (
        <div className="adm-filters">
          <input type="search" value={params.values.q} onChange={(e) => params.set({ q: e.target.value })} placeholder="Tìm theo tên bộ hoặc tên bài…" aria-label="Tìm bộ hoặc bài" />
          <SelectFilter label="Trình độ" all="Trình độ: Tất cả" value={params.values.level} options={LEVEL_OPTIONS} onChange={(level) => params.set({ level })} />
          <SelectFilter label="Trạng thái" all="Trạng thái: Tất cả" value={params.values.status} options={Object.entries(COURSE_STATUS_LABELS)} onChange={(status) => params.set({ status })} />
        </div>
      ) : null}
      {decks && decks.length > 0 && found.length === 0 ? <NoMatch onClear={params.reset}>Không có bộ hay bài khớp.</NoMatch> : null}
      {shown.items.map((deck) => {
        // Publishing covers the whole deck, so count its drafts even when the filters hide some lessons.
        const whole = decks?.find((d) => d.id === deck.id) ?? deck;
        const drafts = whole.lessons.filter((l) => l.status === "draft" || l.status === "in_review" || l.status === "published_with_draft").length;
        return (
        <section key={deck.id} className="adm-card">
          <div className="adm-bar">
            <h2>{deck.title} <span className="muted">· {deck.level ?? "không có trình độ"}</span></h2>
            <div>
              {canEdit ? <><Link className="btn btn-secondary" href={`/admin/course/decks/${deck.id}/new`}>Thêm bài</Link>{" "}</> : null}
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void download(deck.id)}>Tải JSON</button>{" "}
              {canPublish && drafts > 0 ? (
                <button type="button" className="btn btn-sun" disabled={busy} onClick={() => void run(() => adminApi.publishCourseDeck(deck.id))}>
                  {deck.lessons.length < whole.lessons.length ? `Xuất bản cả bộ: ${drafts} bản nháp` : "Xuất bản mọi bản nháp"}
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
                    <td><span className={`adm-status adm-${lesson.status === "published" || lesson.status === "in_review" ? lesson.status : "draft"}`}>{COURSE_STATUS_LABELS[lesson.status]}</span></td>
                    <td>
                      {canEdit && (lesson.status === "draft" || lesson.status === "published_with_draft") ? (
                        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void move(lesson, "submit")}>Gửi duyệt</button>
                      ) : null}{" "}
                      {canPublish && lesson.status !== "published" ? (
                        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void move(lesson, "publish")}>Xuất bản</button>
                      ) : null}{" "}
                      {canPublish && lesson.live ? (
                        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void move(lesson, "hide")}>Ẩn</button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        );
      })}
      {found.length > 0 ? <Pager page={shown.page} total={shown.total} pageSize={shown.pageSize} noun="bộ" onPage={params.setPage} /> : null}
    </div>
  );
};
