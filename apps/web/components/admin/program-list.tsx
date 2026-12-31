"use client";

import { codeSchema, PROGRAM_DESCRIPTION_MAX, PROGRAM_NAME_MAX, type LevelScale, type Program, type ProgramStatus } from "@ielts/shared";
import Link from "next/link";
import { useCallback, useState } from "react";
import { adminApi, ValidationFailed } from "../../lib/admin-api";
import { useCan } from "./admin-shell";
import { NoMatch, Pager, paginate, SelectFilter, useListParams } from "./list-controls";
import { errorText, LoadFailed, useLoad } from "./load-state";
import { PageHeader } from "./page-header";

export const PROGRAM_STATUS_LABEL: Record<ProgramStatus, string> = { draft: "Đang soạn", open: "Đang mở", hidden: "Ẩn" };
export const PROGRAM_STATUSES = Object.entries(PROGRAM_STATUS_LABEL) as [ProgramStatus, string][];

const FILTERS = { q: "", status: "" };

const CreateForm = ({ scales, onDone }: { scales: LevelScale[]; onDone: () => void }) => {
  const [form, setForm] = useState({ id: "", name: "", description: "", levelScaleId: "", status: "draft" as ProgramStatus });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });

  const save = async () => {
    setMessage(null);
    const code = codeSchema.safeParse(form.id);
    const found: Record<string, string> = {};
    if (!code.success) found["id"] = code.error.issues[0]?.message ?? "Mã không hợp lệ";
    if (form.name.trim() === "") found["name"] = "Chưa nhập tên";
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      await adminApi.createProgram({ ...form, levelScaleId: form.levelScaleId || null });
      onDone();
    } catch (error) {
      if (error instanceof ValidationFailed) setErrors(Object.fromEntries(error.errors.map((e) => [e.path, e.message])));
      else setMessage(errorText(error));
      setBusy(false);
    }
  };

  const problem = (name: string) => (errors[name] ? <small className="adm-field-error" role="alert">{errors[name]}</small> : null);

  return (
    <form className="adm-card adm-course-form" aria-label="Khoá mới" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2>Khoá mới</h2>
      <label className="field adm-field"><span>Mã khoá (không đổi được sau khi tạo)</span>
        <input type="text" value={form.id} maxLength={40} onChange={(e) => set({ id: e.target.value })} placeholder="toeic" />{problem("id")}
      </label>
      <label className="field adm-field"><span>Tên khoá</span>
        <input type="text" value={form.name} maxLength={PROGRAM_NAME_MAX} onChange={(e) => set({ name: e.target.value })} />{problem("name")}
      </label>
      <label className="field adm-field"><span>Mô tả</span>
        <textarea rows={2} value={form.description} maxLength={PROGRAM_DESCRIPTION_MAX} onChange={(e) => set({ description: e.target.value })} />{problem("description")}
      </label>
      <label className="field adm-field"><span>Thang trình độ</span>
        <select value={form.levelScaleId} onChange={(e) => set({ levelScaleId: e.target.value })}>
          <option value="">Không dùng thang</option>
          {scales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>{problem("levelScaleId")}
      </label>
      <label className="field adm-field"><span>Trạng thái</span>
        <select value={form.status} onChange={(e) => set({ status: e.target.value as ProgramStatus })}>
          {PROGRAM_STATUSES.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </label>
      {message ? <p role="alert" className="adm-error">{message}</p> : null}
      <div className="adm-course-form-actions"><button type="submit" className="btn" disabled={busy}>Tạo khoá</button></div>
    </form>
  );
};

const matches = (program: Program, q: string, status: string): boolean =>
  (!status || program.status === status) && `${program.name} ${program.id}`.toLowerCase().includes(q.trim().toLowerCase());

export const ProgramList = () => {
  const canManage = useCan("program.manage");
  const params = useListParams(FILTERS);
  const { q, status } = params.values;
  const [adding, setAdding] = useState(false);
  const list = useLoad(useCallback(() => Promise.all([adminApi.programs(), adminApi.levelScales()]), []));
  const [programs, scales] = list.data ?? [null, []];
  const scaleName = (id: string | null) => scales.find((s) => s.id === id)?.name ?? "—";
  const page = programs ? paginate(programs.filter((p) => matches(p, q, status)), params.page) : null;

  return (
    <div>
      <PageHeader route="/admin/courses" title="Khoá học" purpose="Mỗi khoá gom bài học và bài thẻ theo nhóm riêng của nó."
        actions={canManage ? <button type="button" className="btn" onClick={() => setAdding(!adding)}>{adding ? "Đóng" : "Tạo khoá"}</button> : null} />
      {adding ? <CreateForm scales={scales} onDone={() => { setAdding(false); void list.reload(); }} /> : null}
      <div className="adm-filters">
        <input type="search" value={q} maxLength={80} onChange={(e) => params.set({ q: e.target.value })} placeholder="Tìm theo tên hoặc mã…" aria-label="Tìm khoá học" />
        <SelectFilter label="Trạng thái" all="Trạng thái: Tất cả" value={status} options={PROGRAM_STATUSES} onChange={(value) => params.set({ status: value })} />
      </div>
      {list.failed ? <LoadFailed what="danh sách khoá học" onRetry={() => void list.reload()} />
        : page === null ? <p className="empty">Đang tải…</p>
        : page.total === 0 ? (params.filtered ? <NoMatch onClear={params.reset}>Không có khoá nào khớp.</NoMatch> : <p className="empty">Chưa có khoá nào.</p>)
        : (
          <>
            <div className="table-scroll">
              <table className="adm-table">
                <thead><tr><th>Khoá</th><th>Mã</th><th>Thang</th><th>Số bài</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
                <tbody>
                  {page.items.map((p) => (
                    <tr key={p.id}>
                      <td><Link href={`/admin/courses/${p.id}`}>{p.name}</Link>{p.system ? <small className="muted"> · có sẵn</small> : null}</td>
                      <td><code>{p.id}</code></td>
                      <td>{scaleName(p.levelScaleId)}</td>
                      <td>{p.unitCount}</td>
                      <td><span className="adm-status">{PROGRAM_STATUS_LABEL[p.status]}</span></td>
                      <td><Link href={`/admin/courses/${p.id}/settings`} aria-label={`Cài đặt khoá ${p.name}`}>Cài đặt</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page.page} total={page.total} pageSize={page.pageSize} noun="khoá" onPage={params.setPage} />
          </>
        )}
    </div>
  );
};
