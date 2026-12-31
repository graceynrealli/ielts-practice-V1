"use client";

import type { VocabImportAction, VocabImportResult } from "@ielts/shared";
import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { adminApi, ValidationFailed } from "../../lib/admin-api";
import { downloadText } from "../../lib/download";
import { CSV_TEMPLATE, readVocabCsv } from "../../lib/vocab-csv";
import { useCan } from "./admin-shell";
import { Pager, paginate } from "./list-controls";
import { useVocabChoices } from "./vocab-choices";

const ACTION_LABEL: Record<VocabImportAction, string> = {
  create: "Sẽ tạo nháp", exists: "Đã có, bỏ qua", duplicate_in_file: "Trùng trong file, bỏ qua", invalid: "Lỗi",
};

type State =
  | { step: "pick" }
  | { step: "review"; rows: Record<string, string>[]; result: VocabImportResult }
  | { step: "done"; created: number };

const failureText = (error: unknown): string =>
  error instanceof ValidationFailed ? error.errors.map((e) => e.message).join("; ") : "Không gửi được file, hãy thử lại.";

export const VocabImport = () => {
  const canRead = useCan("vocab.read");
  const canEdit = useCan("vocab.edit") && canRead;
  const { programs } = useVocabChoices();
  const [programId, setProgramId] = useState("");
  const [state, setState] = useState<State>({ step: "pick" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);

  if (!canEdit) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(failureText(e));
    }
    setBusy(false);
  };

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const read = readVocabCsv(await file.text());
    if ("error" in read) return setError(read.error);
    await attempt(async () => {
      const result = await adminApi.importVocab(read.rows, programId || null, true);
      setPage(1);
      setState({ step: "review", rows: read.rows, result });
    });
  };

  const create = (rows: Record<string, string>[]) =>
    attempt(async () => {
      const { created } = await adminApi.importVocab(rows, programId || null, false);
      setState({ step: "done", created });
    });

  const found = state.step === "review" ? state.result.rows : [];
  const fresh = found.filter((row) => row.action === "create").length;
  const shown = paginate(found, page);

  return (
    <div className="adm-import">
      <p><Link href="/admin/vocab" className="back">← Kho từ</Link></p>
      <h1>Nhập từ từ file CSV</h1>
      <p className="muted">File UTF-8, dòng đầu là tên cột, tối đa 500 dòng. Từ mới được tạo thành bản nháp.</p>
      {error ? <p role="alert" className="adm-error">{error}</p> : null}

      {state.step === "pick" ? (
        <div className="adm-card adm-course-form">
          <label className="field adm-field"><span>Gắn vào khoá</span>
            <select value={programId} onChange={(e) => setProgramId(e.target.value)}>
              <option value="">Không gắn khoá</option>
              {programs.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label className="field adm-field"><span>File CSV</span>
            <input type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => void pick(e)} />
          </label>
          <button type="button" className="btn btn-secondary" onClick={() => downloadText("tu-mau.csv", CSV_TEMPLATE, "text/csv")}>Tải file mẫu</button>
        </div>
      ) : null}

      {state.step === "review" ? (
        <>
          <p role="status">{found.length} dòng: {fresh} từ mới, {found.filter((r) => r.action === "invalid").length} dòng lỗi.</p>
          <div className="table-scroll">
            <table className="adm-table">
              <thead><tr><th>Dòng</th><th>Từ</th><th>Kết quả</th></tr></thead>
              <tbody>
                {shown.items.map((row) => (
                  <tr key={row.index}>
                    {/* Line 1 of the file names the columns. */}
                    <td>{row.index + 2}</td>
                    <td lang="en">{row.word}</td>
                    <td>{ACTION_LABEL[row.action]}{row.errors.length ? `: ${row.errors.map((e) => `${e.path}: ${e.message}`).join("; ")}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={shown.page} total={shown.total} pageSize={shown.pageSize} noun="dòng" onPage={setPage} />
          <div className="adm-actions">
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setState({ step: "pick" })}>Chọn file khác</button>
            <button type="button" className="btn" disabled={busy || fresh === 0} onClick={() => void create(state.rows)}>Tạo {fresh} từ nháp</button>
          </div>
        </>
      ) : null}

      {state.step === "done" ? (
        <p className="adm-ok" role="status">Đã tạo {state.created} từ nháp. <Link href="/admin/vocab?status=draft">Xem các từ nháp</Link></p>
      ) : null}
    </div>
  );
};
