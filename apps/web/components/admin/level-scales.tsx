"use client";

import { codeSchema, LEVEL_CODE_MAX, LEVELS_MAX, PROGRAM_NAME_MAX, type LevelScale } from "@ielts/shared";
import { useCallback, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { useCan } from "./admin-shell";
import { NoMatch, Pager, paginate, useListParams } from "./list-controls";
import { errorText, LoadFailed, useLoad } from "./load-state";
import { PageHeader } from "./page-header";

const FILTERS = { q: "" };

type Row = { key: number; code: string; name: string; unitCount: number };

/** `scale` is missing for a new one. */
const ScaleForm = ({ scale, onDone }: { scale?: LevelScale; onDone: () => void }) => {
  const [id, setId] = useState("");
  const [name, setName] = useState(scale?.name ?? "");
  const [rows, setRows] = useState<Row[]>(() => (scale?.levels ?? [{ code: "", name: "", unitCount: 0 }]).map((l, key) => ({ ...l, key })));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const patch = (key: number, change: Partial<Row>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...change } : r)));
  const label = scale ? `Thang ${scale.name}` : "Thang mới";

  const save = async () => {
    setMessage(null);
    if (!scale && !codeSchema.safeParse(id).success) return setMessage("Mã thang chỉ gồm chữ thường không dấu, số và gạch nối");
    setBusy(true);
    const levels = rows.map((r) => ({ code: r.code, name: r.name || r.code }));
    try {
      if (scale) await adminApi.updateLevelScale(scale.id, { rowVersion: scale.rowVersion, name, levels });
      else await adminApi.createLevelScale({ id, name, levels });
      onDone();
    } catch (error) {
      setMessage(errorText(error));
      setBusy(false);
    }
  };

  return (
    <form className="adm-card adm-course-form" aria-label={label} onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2>{label}</h2>
      {scale ? null : (
        <label className="field adm-field"><span>Mã thang</span>
          <input type="text" required value={id} maxLength={40} onChange={(e) => setId(e.target.value)} placeholder="toeic-band" />
        </label>
      )}
      <label className="field adm-field"><span>Tên thang</span>
        <input type="text" required value={name} maxLength={PROGRAM_NAME_MAX} onChange={(e) => setName(e.target.value)} />
      </label>
      {rows.map((row, index) => (
        <div key={row.key} className="adm-inline">
          <label className="field adm-field"><span>Mã mức {index + 1}</span>
            <input type="text" required value={row.code} maxLength={LEVEL_CODE_MAX} readOnly={row.unitCount > 0} onChange={(e) => patch(row.key, { code: e.target.value })} />
          </label>
          <label className="field adm-field"><span>Tên mức {index + 1}</span>
            <input type="text" value={row.name} maxLength={PROGRAM_NAME_MAX} onChange={(e) => patch(row.key, { name: e.target.value })} />
          </label>
          <span className="muted">{row.unitCount} bài</span>
          <button type="button" className="btn btn-red" aria-label={`Bỏ mức ${row.code || index + 1}`} disabled={row.unitCount > 0 || rows.length === 1}
            onClick={() => setRows(rows.filter((r) => r.key !== row.key))}>Bỏ</button>
        </div>
      ))}
      <div>
        <button type="button" className="btn btn-secondary" disabled={rows.length >= LEVELS_MAX}
          onClick={() => setRows([...rows, { key: Math.max(0, ...rows.map((r) => r.key)) + 1, code: "", name: "", unitCount: 0 }])}>Thêm mức</button>
      </div>
      {message ? <p role="alert" className="adm-error">{message}</p> : null}
      <div className="adm-course-form-actions"><button type="submit" className="btn" disabled={busy}>Lưu thang</button></div>
    </form>
  );
};

const matches = (scale: LevelScale, q: string): boolean =>
  [scale.id, scale.name, ...scale.levels.map((l) => l.code)].join(" ").toLowerCase().includes(q.trim().toLowerCase());

export const LevelScales = () => {
  const canManage = useCan("program.manage");
  const params = useListParams(FILTERS);
  const [adding, setAdding] = useState(false);
  const list = useLoad(useCallback(() => adminApi.levelScales(), []));
  const page = list.data ? paginate(list.data.filter((s) => matches(s, params.values.q)), params.page) : null;
  const done = () => { setAdding(false); void list.reload(); };

  if (!canManage) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;
  return (
    <div>
      <PageHeader route="/admin/config/levels" title="Thang trình độ" purpose="Các mức dùng để xếp bài trong khoá."
        actions={<button type="button" className="btn" onClick={() => setAdding(!adding)}>{adding ? "Đóng" : "Thêm thang"}</button>} />
      {adding ? <ScaleForm onDone={done} /> : null}
      <div className="adm-filters">
        <input type="search" value={params.values.q} maxLength={80} onChange={(e) => params.set({ q: e.target.value })} placeholder="Tìm theo tên thang hoặc mã mức…" aria-label="Tìm thang trình độ" />
      </div>
      {list.failed ? <LoadFailed what="thang trình độ" onRetry={() => void list.reload()} />
        : page === null ? <p className="empty">Đang tải…</p>
        : page.total === 0 ? <NoMatch onClear={params.reset}>Không có thang nào khớp.</NoMatch>
        : (
          <>
            {page.items.map((scale) => <ScaleForm key={`${scale.id}-${scale.rowVersion}`} scale={scale} onDone={done} />)}
            <Pager page={page.page} total={page.total} pageSize={page.pageSize} noun="thang" onPage={params.setPage} />
          </>
        )}
    </div>
  );
};
