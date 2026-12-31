"use client";

import {
  GROUP_DESCRIPTION_MAX, PROGRAM_DESCRIPTION_MAX, PROGRAM_NAME_MAX,
  type LevelScale, type ProgramDetail, type ProgramStatus,
} from "@ielts/shared";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { GROUP_TEMPLATES, withTemplate } from "../../lib/group-templates";
import { useCan } from "./admin-shell";
import { errorText, LoadFailed, useLoad } from "./load-state";
import { PageHeader } from "./page-header";
import { PROGRAM_STATUSES } from "./program-list";
import { ProgramTabs } from "./program-tabs";

type Saved = { program: ProgramDetail; scales: LevelScale[]; onSaved: (program: ProgramDetail) => void };

const Details = ({ program, scales, onSaved }: Saved) => {
  const router = useRouter();
  const [form, setForm] = useState({
    name: program.name, description: program.description, levelScaleId: program.levelScaleId ?? "",
    status: program.status, sortOrder: program.sortOrder,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage({ text: errorText(error), ok: false });
    }
    setBusy(false);
  };
  const save = () => run(async () => {
    onSaved(await adminApi.updateProgram(program.id, { ...form, levelScaleId: form.levelScaleId || null, rowVersion: program.rowVersion }));
    setMessage({ text: "Đã lưu.", ok: true });
  });
  const remove = () => {
    if (!window.confirm(`Xoá khoá "${program.name}"?`)) return;
    void run(async () => {
      await adminApi.deleteProgram(program.id);
      router.push("/admin/courses");
    });
  };

  return (
    <form className="adm-card adm-course-form" aria-label="Cài đặt khoá" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2>Cài đặt</h2>
      <label className="field adm-field"><span>Tên khoá</span>
        <input type="text" required value={form.name} maxLength={PROGRAM_NAME_MAX} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label className="field adm-field"><span>Mô tả</span>
        <textarea rows={2} value={form.description} maxLength={PROGRAM_DESCRIPTION_MAX} onChange={(e) => set({ description: e.target.value })} />
      </label>
      <label className="field adm-field"><span>Thang trình độ</span>
        <select value={form.levelScaleId} onChange={(e) => set({ levelScaleId: e.target.value })}>
          <option value="">Không dùng thang</option>
          {scales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="field adm-field"><span>Thứ tự</span>
        <input type="number" min={1} value={form.sortOrder} onChange={(e) => set({ sortOrder: Number(e.target.value) })} />
      </label>
      <label className="field adm-field"><span>Trạng thái</span>
        <select value={form.status} onChange={(e) => set({ status: e.target.value as ProgramStatus })}>
          {PROGRAM_STATUSES.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </label>
      {message ? <p role={message.ok ? "status" : "alert"} className={message.ok ? "adm-ok" : "adm-error"}>{message.text}</p> : null}
      <div className="adm-course-form-actions">
        {program.system ? null : <button type="button" className="btn btn-red" disabled={busy} onClick={remove}>Xoá khoá</button>}
        <button type="submit" className="btn" disabled={busy}>Lưu cài đặt</button>
      </div>
    </form>
  );
};

type Row = { key: string; id?: string; code: string; name: string; description: string; unitCount: number };
const rowsOf = (program: ProgramDetail): Row[] => program.groups.map((g) => ({ ...g, key: g.id }));

const Groups = ({ program, onSaved }: Saved) => {
  const [rows, setRows] = useState<Row[]>(() => rowsOf(program));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [added, setAdded] = useState(0);

  const patch = (index: number, change: Partial<Row>) => setRows(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
  const move = (index: number, by: -1 | 1) => {
    const next = [...rows];
    [next[index], next[index + by]] = [next[index + by]!, next[index]!];
    setRows(next);
  };
  const blank = (code = "", name = ""): Row => ({ key: `new-${added}-${code}`, code, name, description: "", unitCount: 0 });
  const addRow = () => { setRows([...rows, blank()]); setAdded(added + 1); };
  const useTemplate = (id: string) => {
    const template = GROUP_TEMPLATES.find((t) => t.id === id);
    if (!template) return;
    setRows(withTemplate<Row>(rows, template.groups).map((g) => ("key" in g ? g : blank(g.code, g.name))));
    setAdded(added + 1);
  };
  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const saved = await adminApi.saveGroups(program.id, program.rowVersion,
        rows.map(({ id, code, name, description }) => ({ ...(id ? { id } : {}), code, name, description })));
      setRows(rowsOf(saved));
      onSaved(saved);
      setMessage({ text: "Đã lưu nhóm.", ok: true });
    } catch (error) {
      setMessage({ text: errorText(error), ok: false });
    }
    setBusy(false);
  };

  return (
    <form className="adm-card adm-course-form" aria-label="Nhóm trong khoá" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2>Nhóm</h2>
      {rows.length === 0 ? <p className="muted">Chưa có nhóm nào. Thêm từng nhóm hoặc lấy từ mẫu.</p> : null}
      {rows.map((row, index) => (
        <fieldset key={row.key} className="adm-group-row" aria-label={row.name || "Nhóm mới"}>
          <label className="field adm-field"><span>Mã</span>
            <input type="text" required value={row.code} maxLength={40} readOnly={row.id !== undefined} onChange={(e) => patch(index, { code: e.target.value })} />
          </label>
          <label className="field adm-field"><span>Tên</span>
            <input type="text" required value={row.name} maxLength={PROGRAM_NAME_MAX} onChange={(e) => patch(index, { name: e.target.value })} />
          </label>
          <label className="field adm-field"><span>Mô tả</span>
            <input type="text" value={row.description} maxLength={GROUP_DESCRIPTION_MAX} onChange={(e) => patch(index, { description: e.target.value })} />
          </label>
          <span className="muted">{row.unitCount} bài</span>
          <span className="adm-actions">
            <button type="button" className="btn btn-secondary" aria-label={`Đưa ${row.name || "nhóm"} lên`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
            <button type="button" className="btn btn-secondary" aria-label={`Đưa ${row.name || "nhóm"} xuống`} disabled={index === rows.length - 1} onClick={() => move(index, 1)}>↓</button>
            <button type="button" className="btn btn-red" aria-label={`Bỏ ${row.name || "nhóm"}`} disabled={row.unitCount > 0}
              title={row.unitCount > 0 ? "Chuyển bài đi trước khi bỏ nhóm" : undefined} onClick={() => setRows(rows.filter((_, i) => i !== index))}>Bỏ</button>
          </span>
        </fieldset>
      ))}
      <div className="adm-filters">
        <button type="button" className="btn btn-secondary" onClick={addRow}>Thêm nhóm</button>
        <select aria-label="Lấy nhóm từ mẫu" value="" onChange={(e) => useTemplate(e.target.value)}>
          <option value="">Lấy từ mẫu…</option>
          {GROUP_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>
      {message ? <p role={message.ok ? "status" : "alert"} className={message.ok ? "adm-ok" : "adm-error"}>{message.text}</p> : null}
      <div className="adm-course-form-actions"><button type="submit" className="btn" disabled={busy}>Lưu nhóm</button></div>
    </form>
  );
};

export const ProgramSettings = ({ programId }: { programId: string }) => {
  const canManage = useCan("program.manage");
  const page = useLoad(useCallback(async () => {
    const [program, scales] = await Promise.all([adminApi.program(programId), adminApi.levelScales()]);
    return { program, scales };
  }, [programId]));
  /** The forms are rebuilt from a saved program: both carry its row version. */
  const onSaved = (program: ProgramDetail) => page.data && page.set({ ...page.data, program });

  return (
    <div>
      <PageHeader route={`/admin/courses/${programId}/settings`} title={page.data?.program.name ?? "Cài đặt khoá"} purpose="Tên, thang trình độ và các nhóm của khoá." />
      <ProgramTabs programId={programId} current="settings" />
      {!canManage ? <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>
        : page.failed ? <LoadFailed what="khoá học" onRetry={() => void page.reload()} />
        : page.data === null ? <p className="empty">Đang tải…</p>
        : (
          <>
            <Details {...page.data} onSaved={onSaved} />
            <Groups {...page.data} onSaved={onSaved} />
          </>
        )}
    </div>
  );
};
