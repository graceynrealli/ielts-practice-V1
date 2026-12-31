"use client";

import type { CourseImportResult } from "@ielts/shared";
import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { adminApi, ValidationFailed } from "../../lib/admin-api";
import { COURSE_ACTION_LABELS, COURSE_TEMPLATE, readCourseFile } from "../../lib/course-import";
import { downloadText } from "../../lib/download";
import { useCan } from "./admin-shell";

type Picked = { name: string; file: unknown; result: CourseImportResult };

const changedIn = (deck: Picked): number => deck.result.lessons.filter((l) => l.action !== "unchanged").length;

type State =
  | { step: "pick" }
  | { step: "review"; decks: Picked[] }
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
      setErrors(e instanceof Error ? e.message.split("\n") : ["Không gửi được file, hãy thử lại."]);
    }
    setBusy(false);
  };

  /** Runs one request for one file, naming the file in whatever goes wrong. */
  const send = async (name: string, file: unknown, dryRun: boolean): Promise<CourseImportResult> => {
    try {
      return await adminApi.courseImport(file, dryRun);
    } catch (e) {
      throw new Error(e instanceof ValidationFailed
        ? e.errors.map((x) => `${name}: ${x.path || "file"}: ${x.message}`).join("\n")
        : `Không gửi được ${name}, hãy thử lại.`);
    }
  };

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const chosen = [...(input.files ?? [])].sort((a, b) => a.name.localeCompare(b.name));
    if (!chosen.length) return;
    void attempt(async () => {
      const decks: Picked[] = [];
      // One by one: every file is checked before any of them is imported.
      for (const entry of chosen) {
        const read = readCourseFile(entry.name, entry.size, await entry.text());
        if ("error" in read) throw new Error(read.error);
        decks.push({ name: entry.name, file: read.file, result: await send(entry.name, read.file, true) });
      }
      setState({ step: "review", decks });
    }).finally(() => {
      // Lets the same files be chosen again after fixing them.
      input.value = "";
    });
  };

  if (!canEdit) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;

  const changes = state.step === "review" ? state.decks.reduce((n, deck) => n + changedIn(deck), 0) : 0;

  return (
    <div className="adm-import">
      <p><Link href="/admin/course/decks">← Bộ thẻ từ</Link></p>
      <h1>Nhập bộ từ</h1>
      <p className="muted">Nhập chỉ tạo bản nháp. Người học thấy bài sau khi bạn xuất bản.</p>
      {errors.length ? (
        <ul className="adm-issues" role="alert">{errors.map((message) => <li key={message}>{message}</li>)}</ul>
      ) : null}

      {state.step === "pick" ? (
        <div className="adm-card adm-drop">
          <label>
            Chọn file JSON, mỗi file một bộ từ (chọn được nhiều file)
            <input type="file" multiple accept="application/json,.json" disabled={busy} onChange={pick} />
          </label>
          <button type="button" className="btn" onClick={() => downloadText("bo-tu-mau.json", `${JSON.stringify(COURSE_TEMPLATE, null, 2)}\n`)}>
            Tải file mẫu
          </button>
        </div>
      ) : null}

      {state.step === "review" ? (
        <>
          {canPublish ? null : <p className="muted">Tên, cấp và thứ tự của bộ đã có chỉ đổi khi người có quyền xuất bản nhập file.</p>}
          {state.decks.map(({ name, result }) => (
            <section key={name}>
              <h2>{result.deck.title} · {result.deck.level ?? "không có trình độ"}</h2>
              <p className="muted">{name}</p>
              <div className="table-scroll">
                <table className="adm-table">
                  <thead><tr><th>Bài</th><th>Số thẻ</th><th>Kết quả</th></tr></thead>
                  <tbody>
                    {result.lessons.map((lesson) => (
                      <tr key={lesson.id}>
                        <td>{lesson.title}</td>
                        <td>{lesson.cardCount}</td>
                        <td>{COURSE_ACTION_LABELS[lesson.action]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
          <div>
            <button
              type="button"
              className="btn btn-sun"
              disabled={busy || (changes === 0 && !canPublish)}
              onClick={() => void attempt(async () => {
                const imported: string[] = [];
                for (const { name, file } of state.decks) {
                  try {
                    await send(name, file, false);
                  } catch (e) {
                    // Earlier files are already drafts: say so, and drop the outdated preview.
                    if (!imported.length) throw e;
                    setState({ step: "pick" });
                    throw new Error(`${(e as Error).message}\nĐã nhập thành bản nháp: ${imported.join(", ")}`);
                  }
                  imported.push(name);
                }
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
          Đã nhập {state.count} bài thành bản nháp. <Link href="/admin/course/decks">Xem và xuất bản</Link>
        </p>
      ) : null}
    </div>
  );
};
