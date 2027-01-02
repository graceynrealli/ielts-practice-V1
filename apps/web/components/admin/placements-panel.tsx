"use client";

import type { LevelScale, PlacementInput, ProgramDetail, UnitType } from "@ielts/shared";
import { useCallback, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { useCan } from "./admin-shell";
import { errorText, LoadFailed, useLoad } from "./load-state";

type Row = { programId: string; groupId: string; levelCode: string };

/** The programs one lesson or card lesson appears in (FEAT-038 AC14). Saving takes effect at once (R3). */
export const PlacementsPanel = ({ type, unitId }: { type: UnitType; unitId: string }) => {
  const page = useLoad(useCallback(async () => {
    const [placements, programs, scales] = await Promise.all([adminApi.placements(type, unitId), adminApi.programs(), adminApi.levelScales()]);
    const details = await Promise.all(programs.map((p) => adminApi.program(p.id)));
    return { placements, details, scales };
  }, [type, unitId]));
  const data = page.data;

  if (page.failed) return <LoadFailed what="chỗ xếp bài" onRetry={() => void page.reload()} />;
  if (!data) return <p className="empty">Đang tải chỗ xếp bài…</p>;
  const rows = data.placements.map((p) => ({ programId: p.programId, groupId: p.groupId, levelCode: p.levelCode ?? "" }));
  return <PlacementsForm key={JSON.stringify(rows)} type={type} unitId={unitId} saved={rows} programs={data.details} scales={data.scales} onSaved={() => void page.reload()} />;
};

type FormProps = { type: UnitType; unitId: string; saved: Row[]; programs: ProgramDetail[]; scales: LevelScale[]; onSaved: () => void };

const PlacementsForm = ({ type, unitId, saved, programs, scales, onSaved }: FormProps) => {
  // The server wants edit or publish (which of the two depends on the unit's status, and it says so).
  const mayEdit = useCan(type === "lesson" ? "lesson.edit" : "vocab.edit");
  const mayPublish = useCan(type === "lesson" ? "lesson.publish" : "vocab.publish");
  const canSave = mayEdit || mayPublish;
  const [rows, setRows] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const changed = JSON.stringify(rows) !== JSON.stringify(saved);
  const patch = (index: number, change: Partial<Row>) => setRows(rows.map((r, i) => (i === index ? { ...r, ...change } : r)));
  const programOf = (id: string) => programs.find((p) => p.id === id);
  const levelsOf = (id: string) => scales.find((s) => s.id === programOf(id)?.levelScaleId)?.levels ?? [];
  const free = programs.filter((p) => p.groups.length > 0 && !rows.some((r) => r.programId === p.id));

  const add = () => {
    const program = free[0];
    if (!program) return;
    setRows([...rows, { programId: program.id, groupId: program.groups[0]?.id ?? "", levelCode: levelsOf(program.id)[0]?.code ?? "" }]);
  };
  const save = async () => {
    setBusy(true);
    setMessage(null);
    const placements: PlacementInput[] = rows.map((r) => ({ programId: r.programId, groupId: r.groupId, levelCode: r.levelCode || null }));
    try {
      await adminApi.savePlacements(type, unitId, placements);
      onSaved();
    } catch (error) {
      setMessage(errorText(error));
      setBusy(false);
    }
  };

  return (
    <form className="adm-card adm-course-form" aria-label="Chỗ xếp bài" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2>Bài nằm trong khoá nào</h2>
      <p className="muted">Đổi ở đây có hiệu lực ngay, không cần tạo phiên bản mới. Lộ trình của học viên chỉ lấy bài có trình độ CEFR.</p>
      {rows.length === 0 ? <p className="muted">Bài chưa nằm trong khoá nào.</p> : null}
      {canSave ? null : <p className="muted">Bạn chỉ xem được, chưa có quyền đổi chỗ xếp bài.</p>}
      <fieldset className="adm-fieldset" disabled={!canSave}>
      {rows.map((row, index) => {
        const program = programOf(row.programId);
        const name = program?.name ?? row.programId;
        const levels = levelsOf(row.programId);
        return (
          <div key={row.programId} className="adm-inline">
            <label className="field adm-field"><span>Khoá {index + 1}</span>
              <select value={row.programId} onChange={(e) => patch(index, {
                programId: e.target.value, groupId: programOf(e.target.value)?.groups[0]?.id ?? "", levelCode: levelsOf(e.target.value)[0]?.code ?? "",
              })}>
                {programs.filter((p) => p.id === row.programId || free.includes(p)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label className="field adm-field"><span>Nhóm trong {name}</span>
              <select value={row.groupId} onChange={(e) => patch(index, { groupId: e.target.value })}>
                {program?.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </label>
            {levels.length > 0 ? (
              <label className="field adm-field"><span>Trình độ trong {name}</span>
                <select value={row.levelCode} onChange={(e) => patch(index, { levelCode: e.target.value })}>
                  <option value="">Không ghi trình độ</option>
                  {levels.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
                </select>
              </label>
            ) : null}
            {canSave ? <button type="button" className="btn btn-red" aria-label={`Bỏ khỏi ${name}`} onClick={() => setRows(rows.filter((_, i) => i !== index))}>Bỏ</button> : null}
          </div>
        );
      })}
      </fieldset>
      {canSave ? <div><button type="button" className="btn btn-secondary" disabled={free.length === 0} onClick={add}>Thêm vào khoá khác</button></div> : null}
      {message ? <p role="alert" className="adm-error">{message}</p> : null}
      {canSave ? <div className="adm-course-form-actions"><button type="submit" className="btn" disabled={busy || !changed}>Lưu chỗ xếp</button></div> : null}
    </form>
  );
};
