"use client";

import type { CourseImportResult } from "@ielts/shared";
import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { adminApi, ValidationFailed } from "../../lib/admin-api";
import { COURSE_ACTION_LABELS, COURSE_TEMPLATE, readCourseFile } from "../../lib/course-import";
import { downloadText } from "../../lib/download";
import { useCan } from "./admin-shell";

type State =
  | { step: "pick" }
  | { step: "review"; file: unknown; result: CourseImportResult }
  | { step: "done"; count: number };

export const CourseImport = () => {
  const canEdit = useCan("vocab.edit");
  // The deck's own name, level and order are changed by someone who can publish.
  const canPublish = useCan("vocab.publish");
  const [state, setState] = useState<State>({ step: "pick" });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true);
    setErrors([]);
    try {
      await action();
    } catch (e) {
      setErrors(e instanceof ValidationFailed ? e.errors.map((x) => `${x.path || "file"}: ${x.message}`) : ["Không gửi được file, hãy thử lại."]);
    }
    setBusy(false);
  };

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const chosen = input.files?.[0];
    if (!chosen) return;
    void attempt(async () => {
      const read = readCourseFile(chosen.name, chosen.size, await chosen.text());
      // Lets the same file be chosen again after fixing it.
      input.value = "";
      if ("error" in read) setErrors([read.error]);
      else setState({ step: "review", file: read.file, result: await adminApi.courseImport(read.file, true) });
    });
  };

  if (!canEdit) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;

  const changes = state.step === "review" ? state.result.lessons.filter((l) => l.action !== "unchanged").length : 0;

  return (
    <div className="adm-import">
      <p><Link href="/admin/course">← Khoá từ vựng</Link></p>
      <h1>Nhập bộ từ</h1>
      <p className="muted">Nhập chỉ tạo bản nháp. Người học thấy bài sau khi bạn xuất bản.</p>
      {errors.length ? (
        <ul className="adm-issues" role="alert">{errors.map((message) => <li key={message}>{message}</li>)}</ul>
      ) : null}

      {state.step === "pick" ? (
        <div className="adm-card adm-drop">
          <label>
            Chọn file JSON của một bộ từ
            <input type="file" accept="application/json,.json" disabled={busy} onChange={pick} />
          </label>
          <button type="button" className="btn" onClick={() => downloadText("bo-tu-mau.json", `${JSON.stringify(COURSE_TEMPLATE, null, 2)}\n`)}>
            Tải file mẫu
          </button>
        </div>
      ) : null}

      {state.step === "review" ? (
        <>
          <h2>{state.result.deck.title} · {state.result.deck.level}</h2>
          {canPublish ? null : <p className="muted">Tên, cấp và thứ tự của bộ đã có chỉ đổi khi người có quyền xuất bản nhập file.</p>}
          <div className="table-scroll">
            <table className="adm-table">
              <thead><tr><th>Bài</th><th>Số thẻ</th><th>Kết quả</th></tr></thead>
              <tbody>
                {state.result.lessons.map((lesson) => (
                  <tr key={lesson.id}>
                    <td>{lesson.title}</td>
                    <td>{lesson.cardCount}</td>
                    <td>{COURSE_ACTION_LABELS[lesson.action]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <button
              type="button"
              className="btn btn-sun"
              disabled={busy || (changes === 0 && !canPublish)}
              onClick={() => void attempt(async () => {
                await adminApi.courseImport(state.file, false);
                setState({ step: "done", count: changes });
              })}
            >
              {changes === 0 ? "Cập nhật thông tin bộ" : `Nhập ${changes} bài`}
            </button>{" "}
            <button type="button" className="btn" disabled={busy} onClick={() => setState({ step: "pick" })}>Chọn file khác</button>
          </div>
        </>
      ) : null}

      {state.step === "done" ? (
        <p className="adm-ok" role="status">
          Đã nhập {state.count} bài thành bản nháp. <Link href="/admin/course">Xem và xuất bản</Link>
        </p>
      ) : null}
    </div>
  );
};
