"use client";

import { EXPORT_MAX_IDS, levelSchema, type ExportSource, type VersionStatus } from "@ielts/shared";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { adminApi, type LessonSummary } from "../../lib/admin-api";
import { neverPublished } from "../../lib/lesson-transfer";
import { DEFAULT_COURSE, NEW_UNIT, unitPath } from "../../lib/editor-steps";
import { useCan } from "./admin-shell";
import { PageHeader } from "./page-header";
import { ExportDialog } from "./export-dialog";
import { NoMatch, Pager, paginate, SelectFilter, useListParams } from "./list-controls";
import { downloadLessons } from "./lesson-download";

export const STATUS_LABEL: Record<VersionStatus, string> = {
  draft: "Bản nháp",
  in_review: "Chờ duyệt",
  published: "Đã xuất bản",
  superseded: "Bản cũ",
};

const ARCHIVED = "archived";
const FILTERS = { q: "", level: "", status: "" };
const LEVEL_OPTIONS = levelSchema.options.map((level) => [level, level] as const);

const matches = (lesson: LessonSummary, { q, level, status }: typeof FILTERS): boolean => {
  const needle = q.trim().toLowerCase();
  return (
    (needle === "" || lesson.title.toLowerCase().includes(needle) || lesson.id.toLowerCase().includes(needle)) &&
    (level === "" || lesson.level === level) &&
    (status === "" || (status === ARCHIVED ? lesson.archived : lesson.latestStatus === status))
  );
};

export const LessonList = () => {
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const params = useListParams(FILTERS);
  const canEdit = useCan("lesson.edit");
  const canExport = useCan("lesson.read_draft");
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    adminApi.lessons().then(setLessons).catch(() => setFailed(true));
  }, []);

  const found = useMemo(() => (lessons ?? []).filter((l) => matches(l, params.values)), [lessons, params.values]);
  const shown = paginate(found, params.page);

  const toggle = (ids: readonly string[], on: boolean) => {
    const next = new Set(chosen);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    setChosen(next);
  };

  const download = async (source: ExportSource) => {
    setBusy(true);
    setNotice(null);
    setNotice(await downloadLessons([...chosen], source));
    setBusy(false);
    setAsking(false);
  };

  if (failed) return <p className="empty">Không tải được danh sách bài.</p>;
  if (!lessons) return <p className="empty">Đang tải…</p>;

  return (
    <div>
      <PageHeader
        route="/admin/lessons"
        title="Tất cả bài học"
        purpose="Soạn, gửi duyệt và xuất bản bài học."
        actions={
          canEdit ? (
            <>
              <Link href="/admin/lessons/import" className="btn btn-secondary">Nhập từ file</Link>
              <Link href={`${unitPath(DEFAULT_COURSE, NEW_UNIT)}/info`} className="btn">+ Tạo bài mới</Link>
            </>
          ) : null
        }
      />
      <div className="adm-filters">
        <input type="search" value={params.values.q} onChange={(e) => params.set({ q: e.target.value })} placeholder="Tìm theo tên hoặc mã bài…" aria-label="Tìm bài" />
        <SelectFilter label="Trình độ" all="Trình độ: Tất cả" value={params.values.level} options={LEVEL_OPTIONS} onChange={(level) => params.set({ level })} />
        <SelectFilter label="Trạng thái" all="Trạng thái: Tất cả" value={params.values.status}
          options={[...Object.entries(STATUS_LABEL), [ARCHIVED, "Đã lưu trữ"]]} onChange={(status) => params.set({ status })} />
      </div>
      {lessons.length === 0 ? (
        <p className="empty">Chưa có bài nào. Tạo bài đầu tiên.</p>
      ) : found.length === 0 ? (
        <NoMatch onClear={params.reset}>Không có bài khớp.</NoMatch>
      ) : (
        <>
        <div className="table-scroll">
          <table className="adm-table">
            <thead><tr>{canExport && <th><input type="checkbox" aria-label="Chọn tất cả bài trên trang này"
              checked={shown.items.every((l) => chosen.has(l.id))} onChange={(e) => toggle(shown.items.map((l) => l.id), e.target.checked)} /></th>}<th>Mã</th><th>Tên bài</th><th>Cấp</th><th>Trạng thái</th><th>Bản</th></tr></thead>
            <tbody>
              {shown.items.map((l) => (
                <tr key={l.id}>
                  {canExport && <td><input type="checkbox" aria-label={`Chọn ${l.id}`} checked={chosen.has(l.id)} onChange={(e) => toggle([l.id], e.target.checked)} /></td>}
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
        <Pager page={shown.page} total={shown.total} pageSize={shown.pageSize} noun="bài" onPage={params.setPage} />
        </>
      )}
      {canExport && (chosen.size > 0 || notice) && (
        <div className="adm-selection">
          {/* Next to the button that was pressed: the list is long and a message above it would be out of sight. */}
          {notice && <p role={notice.kind === "error" ? "alert" : "status"} className={notice.kind === "error" ? "adm-error" : "adm-ok"}>{notice.text}</p>}
          {chosen.size > 0 && (
            <div className="adm-card adm-selection-bar" role="region" aria-label="Bài đã chọn">
              <span>Đã chọn <strong>{chosen.size}</strong> bài{chosen.size > EXPORT_MAX_IDS && ` (tối đa ${EXPORT_MAX_IDS} bài mỗi lần)`}</span>
              <div className="adm-actions">
                {found.length > shown.items.length && found.some((l) => !chosen.has(l.id)) && (
                  <button type="button" className="btn btn-secondary" onClick={() => toggle(found.map((l) => l.id), true)}>Chọn cả {found.length} bài khớp</button>
                )}
                <button type="button" className="btn btn-secondary" onClick={() => { setChosen(new Set()); setNotice(null); }}>Bỏ chọn</button>
                <button type="button" className="btn" disabled={busy || chosen.size > EXPORT_MAX_IDS} onClick={() => setAsking(true)}>Tải JSON</button>
              </div>
            </div>
          )}
        </div>
      )}
      {asking && (
        <ExportDialog count={chosen.size} unpublished={neverPublished(lessons, chosen)} busy={busy}
          onCancel={() => setAsking(false)} onConfirm={(source) => void download(source)} />
      )}
    </div>
  );
};
