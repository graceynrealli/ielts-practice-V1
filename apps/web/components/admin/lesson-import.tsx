"use client";

import { issueLabel, type ImportPreview, type ImportStatus, type PlacementInput } from "@ielts/shared";
import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { adminApi, Conflict } from "../../lib/admin-api";
import { downloadText } from "../../lib/download";
import {
  failureText, importable, parseImportFile, sampleLessonText, shortValue, tooLarge, TOO_LARGE_TEXT, withBatchIssues, withRateLimit,
} from "../../lib/lesson-import";
import { useCan } from "./admin-shell";

const STATUS: Record<ImportStatus, { label: string; action: string }> = {
  new: { label: "Bài mới", action: "Tạo bài và bản nháp v1" },
  changed: { label: "Thay đổi", action: "Tạo bản nháp mới" },
  identical: { label: "Giống hệt", action: "Không làm gì" },
  open_draft: { label: "Đang có nháp", action: "Xử lý bản nháp trước" },
  archived: { label: "Đã lưu trữ", action: "Bỏ qua" },
  invalid: { label: "Lỗi", action: "Không nhập" },
};

const CHANGE_LABEL = { added: "Thêm", removed: "Bỏ", changed: "Sửa" } as const;

type Row = { lesson: unknown; preview: ImportPreview | null; failure: string | null; chosen: boolean };
type Result = { name: string; lessonId: string | null; failure: string | null; openDraft: boolean };
type Step =
  | { name: "pick"; error: string | null }
  | { name: "checking"; done: number; total: number }
  | { name: "preview"; rows: Row[] }
  | { name: "importing"; done: number; total: number }
  | { name: "result"; results: Result[]; rows: Row[] };

const rowName = (lesson: unknown, index: number): string => {
  const id = (lesson as { id?: unknown } | null)?.id;
  return typeof id === "string" && id !== "" ? id : `Bài thứ ${index + 1}`;
};

const lessonHref = (id: string): string => `/admin/lessons/${encodeURIComponent(id)}`;

const tooLargePreview: ImportPreview = { status: "invalid", latestNumber: null, errors: [{ path: "", message: TOO_LARGE_TEXT }], warnings: [], changes: [] };

const Details = ({ preview }: { preview: ImportPreview }) => (
  <>
    {preview.errors.length > 0 && (
      <details>
        <summary>Xem {preview.errors.length} lỗi</summary>
        <ul>{preview.errors.map((e, i) => <li key={i}><strong>{issueLabel(e.path)}</strong>: {e.message}</li>)}</ul>
        <button type="button" className="btn btn-secondary btn-small"
          onClick={() => void navigator.clipboard.writeText(preview.errors.map((e) => `${issueLabel(e.path)}: ${e.message}`).join("\n"))}>Sao chép danh sách lỗi</button>
      </details>
    )}
    {preview.changes.length > 0 && (
      <details>
        <summary>Xem khác biệt ({preview.changes.length})</summary>
        <ul>
          {preview.changes.map((c) => (
            <li key={c.path}>
              <strong>{CHANGE_LABEL[c.kind]} · {issueLabel(c.path)}</strong>
              {c.before !== undefined && <span className="adm-before">− {shortValue(c.before)}</span>}
              {c.after !== undefined && <span className="adm-after">+ {shortValue(c.after)}</span>}
            </li>
          ))}
        </ul>
      </details>
    )}
    {preview.warnings.length > 0 && (
      <ul className="adm-warnings">{preview.warnings.map((w) => <li key={w.path}>{issueLabel(w.path)}: {w.message}</li>)}</ul>
    )}
  </>
);

/** `file`, when the import screen already has one, skips the file choice; `placement` is where new lessons go. */
type Props = { placement?: PlacementInput; file?: File; onRestart?: () => void };

export const LessonImport = ({ placement, file, onRestart }: Props = {}) => {
  const canEdit = useCan("lesson.edit");
  const [step, setStep] = useState<Step>({ name: "pick", error: null });
  const input = useRef<HTMLInputElement>(null);
  /** Bumped when the screen is left or another file is chosen, so a running loop stops. */
  const run = useRef(0);

  useEffect(() => () => void (run.current += 1), []);

  const busy = step.name === "checking" || step.name === "importing";
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // In-app links do not unload the page, yet leaving stops the loop half way: ask first.
    const confirmLeave = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank" || window.confirm("Đang xử lý file. Rời trang sẽ dừng giữa chừng. Vẫn rời?")) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", confirmLeave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", confirmLeave, true);
    };
  }, [busy]);

  const check = async (lessons: readonly unknown[]) => {
    const mine = ++run.current;
    const previews: (ImportPreview | null)[] = [];
    const failures: (string | null)[] = [];
    for (const [i, lesson] of lessons.entries()) {
      setStep({ name: "checking", done: i + 1, total: lessons.length });
      try {
        previews.push(tooLarge(lesson) ? tooLargePreview : await withRateLimit(() => (placement ? adminApi.previewImport(lesson, placement) : adminApi.previewImport(lesson))));
        failures.push(null);
      } catch (error) {
        previews.push(null);
        failures.push(failureText(error));
      }
      if (run.current !== mine) return;
    }
    const merged = withBatchIssues(lessons, previews);
    setStep({
      name: "preview",
      rows: lessons.map((lesson, i) => {
        const preview = merged[i] ?? null;
        return { lesson, preview, failure: failures[i] ?? null, chosen: importable(preview) };
      }),
    });
  };

  const read = async (file: File | undefined) => {
    if (!file) return;
    const parsed = parseImportFile(await file.text());
    if (parsed.ok) await check(parsed.lessons);
    else setStep({ name: "pick", error: parsed.error });
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    void read(e.dataTransfer.files[0]);
  };

  useEffect(() => {
    void read(file);
    // Once per chosen file: the screen mounts this again for another file or another place.
  }, [file]);

  const create = async (rows: Row[]) => {
    const mine = ++run.current;
    const chosen = rows.flatMap((row, i) => (row.chosen ? [{ row, name: rowName(row.lesson, i) }] : []));
    const results: Result[] = [];
    for (const [i, { row, name }] of chosen.entries()) {
      setStep({ name: "importing", done: i + 1, total: chosen.length });
      const lessonId = row.preview?.lessonId ?? null;
      try {
        const latest = row.preview?.latestNumber ?? null;
        await withRateLimit(() => (placement ? adminApi.importLesson(row.lesson, latest, placement) : adminApi.importLesson(row.lesson, latest)));
        results.push({ name, lessonId, failure: null, openDraft: false });
      } catch (error) {
        // A conflict may be someone else's draft: offer the way to it.
        results.push({ name, lessonId, failure: failureText(error), openDraft: error instanceof Conflict });
      }
      if (run.current !== mine) return;
    }
    setStep({ name: "result", results, rows });
  };

  if (!canEdit) return <p className="empty">Bạn không có quyền nhập bài.</p>;

  const restart = () => {
    run.current += 1;
    if (onRestart) return onRestart();
    setStep({ name: "pick", error: null });
  };
  const stepNumber = step.name === "pick" || step.name === "checking" ? 1 : step.name === "preview" ? 2 : 3;

  return (
    <div className="adm-import">
      {file ? null : (
        <>
          <Link href="/admin/lessons" className="back">← Bài học</Link>
          <h1>Nhập bài học</h1>
        </>
      )}
      <ol className="adm-steps">
        {["Chọn file", "Xem trước", "Kết quả"].map((label, i) => (
          <li key={label} aria-current={stepNumber === i + 1 ? "step" : undefined}>{i + 1} {label}</li>
        ))}
      </ol>

      {step.name === "pick" && step.error && <p className="adm-error" role="alert">{step.error}</p>}
      {step.name === "pick" && file && step.error && <button type="button" className="btn btn-secondary" onClick={restart}>Chọn file khác</button>}
      {step.name === "pick" && !file && (
        <>
          <div className="adm-card adm-drop" onDragOver={(e) => e.preventDefault()} onDrop={drop}>
            <p>Kéo file JSON vào đây hoặc</p>
            <button type="button" className="btn" onClick={() => input.current?.click()}>Chọn file</button>
            <input ref={input} type="file" accept=".json,application/json" hidden
              onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void read(file); }} />
            <p className="muted">Một bài hoặc một mảng bài. Mỗi bài tối đa 2 MB. Nhập chỉ tạo bản nháp.</p>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => downloadText("bai-mau.json", sampleLessonText())}>Tải file mẫu</button>
          </div>
        </>
      )}

      {busy && <p className="muted">Giữ trang này mở. File nhiều bài có lúc phải chờ khoảng một phút.</p>}
      {step.name === "checking" && <p className="empty" role="status">Đang kiểm tra bài {step.done}/{step.total}…</p>}
      {step.name === "importing" && <p className="empty" role="status">Đang tạo bản nháp {step.done}/{step.total}…</p>}

      {step.name === "preview" && (() => {
        const { rows } = step;
        const count = rows.filter((r) => r.chosen).length;
        const unchecked = rows.filter((r) => r.failure !== null).length;
        const toggle = (index: number) => setStep({ name: "preview", rows: rows.map((r, i) => (i === index ? { ...r, chosen: !r.chosen } : r)) });
        return (
          <>
            <div className="chips">
              {(Object.keys(STATUS) as ImportStatus[]).map((status) => {
                const n = rows.filter((r) => r.preview?.status === status).length;
                return n > 0 && <span key={status} className="chip">{n} {STATUS[status].label.toLowerCase()}</span>;
              })}
            </div>
            {unchecked > 0 && (
              <p className="adm-error" role="alert">
                {unchecked} bài chưa kiểm tra được.{" "}
                <button type="button" className="btn btn-secondary btn-small" onClick={() => void check(rows.map((r) => r.lesson))}>Kiểm tra lại</button>
              </p>
            )}
            <div className="table-scroll">
              <table className="adm-table">
                <thead><tr><th>Chọn</th><th>Bài</th><th>Kết quả</th><th>Sẽ làm gì</th></tr></thead>
                <tbody>
                  {rows.map((row, i) => {
                    const name = rowName(row.lesson, i);
                    const status = row.preview?.status;
                    return (
                      <tr key={i}>
                        <td><input type="checkbox" aria-label={`Chọn ${name}`} checked={row.chosen} disabled={!importable(row.preview)} onChange={() => toggle(i)} /></td>
                        <td>{name}</td>
                        <td>{status ? <span className={`adm-status adm-import-${status}`}>{STATUS[status].label}</span> : "Chưa kiểm tra"}</td>
                        <td>
                          {status ? STATUS[status].action : row.failure}
                          {status === "open_draft" && row.preview?.lessonId && <> · <Link href={lessonHref(row.preview.lessonId)} target="_blank">Mở bản nháp</Link></>}
                          {row.preview && <Details preview={row.preview} />}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="adm-actions">
              <button type="button" className="btn btn-secondary" onClick={restart}>Chọn file khác</button>
              <button type="button" className="btn" disabled={count === 0} onClick={() => void create(rows)}>Tạo {count} bản nháp</button>
            </div>
            {count === 0 && <p className="muted">{rows.some((r) => importable(r.preview)) ? "Chọn ít nhất một bài." : "Không có bài nào nhập được."}</p>}
          </>
        );
      })()}

      {step.name === "result" && (() => {
        const { results, rows } = step;
        const made = results.filter((r) => r.failure === null).length;
        const failed = results.length - made;
        return (
          <>
            <p className={failed > 0 ? "adm-error" : "adm-ok"} role="status">
              Đã tạo {made} bản nháp.{failed > 0 && ` ${failed} bài chưa tạo được.`} Học viên chưa thấy thay đổi nào.
            </p>
            <div className="table-scroll">
              <table className="adm-table">
                <thead><tr><th>Bài</th><th>Kết quả</th></tr></thead>
                <tbody>
                  {results.map((r, i) => (
                    <tr key={i}>
                      <td>{r.name}</td>
                      <td>
                        {r.failure === null ? "Đã tạo" : `Chưa tạo. ${r.failure}`}
                        {r.lessonId && (r.failure === null || r.openDraft) && (
                          <> · <Link href={lessonHref(r.lessonId)}>{r.failure === null ? "Mở để kiểm tra" : "Mở bài đó"}</Link></>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="adm-actions">
              {failed > 0 && <button type="button" className="btn btn-secondary" onClick={() => void check(rows.map((r) => r.lesson))}>Kiểm tra lại file này</button>}
              <button type="button" className="btn btn-secondary" onClick={restart}>Nhập file khác</button>
              <Link href="/admin/lessons" className="btn">Về danh sách bài</Link>
            </div>
          </>
        );
      })()}
    </div>
  );
};
