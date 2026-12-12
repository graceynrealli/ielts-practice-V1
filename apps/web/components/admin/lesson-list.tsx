"use client";

import type { VersionStatus } from "@ielts/shared";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { adminApi, type LessonSummary } from "../../lib/admin-api";
import { useCan } from "./admin-shell";

export const STATUS_LABEL: Record<VersionStatus, string> = {
  draft: "Bản nháp",
  in_review: "Chờ duyệt",
  published: "Đã xuất bản",
  superseded: "Bản cũ",
};

type Filter = "all" | "A1" | "A2" | "draft" | "in_review";

const matches = (lesson: LessonSummary, filter: Filter): boolean => {
  if (filter === "all") return true;
  if (filter === "draft" || filter === "in_review") return lesson.latestStatus === filter;
  return lesson.level === filter;
};

export const LessonList = () => {
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const canEdit = useCan("lesson.edit");

  useEffect(() => {
    adminApi.lessons().then(setLessons).catch(() => setFailed(true));
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (lessons ?? []).filter((l) => matches(l, filter) && (q === "" || l.title.toLowerCase().includes(q) || l.id.includes(q)));
  }, [lessons, query, filter]);

  if (failed) return <p className="empty">Không tải được danh sách bài.</p>;
  if (!lessons) return <p className="empty">Đang tải…</p>;

  return (
    <div>
      <div className="adm-bar">
        <h1>Bài học</h1>
        {canEdit && <Link href="/admin/lessons/new" className="btn">+ Tạo bài mới</Link>}
      </div>
      <div className="adm-filters">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo tên hoặc mã bài…" aria-label="Tìm bài" />
        {(["all", "A1", "A2", "draft", "in_review"] as const).map((f) => (
          <button key={f} type="button" className={`chip${filter === f ? " chip-chosen" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "Tất cả" : f === "draft" ? "Bản nháp" : f === "in_review" ? "Chờ duyệt" : f}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="empty">{lessons.length === 0 ? "Chưa có bài nào. Tạo bài đầu tiên." : "Không có bài khớp."}</p>
      ) : (
        <div className="table-scroll">
          <table className="adm-table">
            <thead><tr><th>Mã</th><th>Tên bài</th><th>Cấp</th><th>Trạng thái</th><th>Bản</th></tr></thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.id}>
                  <td>{l.id}</td>
                  <td><Link href={`/admin/lessons/${encodeURIComponent(l.id)}`}>{l.title}</Link>{l.archived && <em> (đã lưu trữ)</em>}</td>
                  <td>{l.level}</td>
                  <td><span className={`adm-status adm-${l.latestStatus}`}>{STATUS_LABEL[l.latestStatus]}</span>
                    {l.publishedNumber !== null && l.latestStatus !== "published" && <small> · đang xuất bản v{l.publishedNumber}</small>}</td>
                  <td>v{l.latestNumber}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
