"use client";

import type { ProgramDetail, Unit, UnitStatus, UnitType } from "@ielts/shared";
import Link from "next/link";
import { useCallback, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { NEW_UNIT, unitPath } from "../../lib/editor-steps";
import { moveUnit } from "../../lib/unit-order";
import { useCan } from "./admin-shell";
import { NoMatch, Pager, paginate, SelectFilter, useListParams } from "./list-controls";
import { errorText, LoadFailed, useLoad } from "./load-state";
import { PageHeader } from "./page-header";
import { ProgramTabs } from "./program-tabs";

export const UNIT_STATUS_LABEL: Record<UnitStatus, string> = {
  draft: "Nháp", in_review: "Chờ duyệt", published: "Đã xuất bản", published_with_draft: "Có bản nháp mới", hidden: "Đang ẩn", archived: "Đã lưu trữ",
};
const TYPE_LABEL: Record<UnitType, string> = { lesson: "Bài học", cards: "Bài thẻ" };
const BADGE: Partial<Record<UnitStatus, string>> = { published: "adm-published", in_review: "adm-in_review" };

export const unitHref = (programId: string, { type, id }: Pick<Unit, "type" | "id">): string =>
  type === "lesson" ? `${unitPath(programId, id)}/info` : `/admin/course/lessons/${encodeURIComponent(id)}`;

const FILTERS = { q: "", group: "", type: "", status: "", level: "" };

export const ProgramContent = ({ programId }: { programId: string }) => {
  const params = useListParams(FILTERS);
  const { q, group, type, status, level } = params.values;
  const page = useLoad(useCallback(async () => {
    const [program, units] = await Promise.all([adminApi.program(programId), adminApi.units(programId)]);
    return { program, units };
  }, [programId]));
  const canAdd = useCan("lesson.edit");
  const canReadCards = useCan("vocab.read");
  const canAddCards = useCan("vocab.edit") && canReadCards;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const program: ProgramDetail | undefined = page.data?.program;
  const units = page.data?.units ?? [];
  const found = units.filter((u) =>
    (!group || u.groupId === group) && (!type || u.type === type) && (!status || u.status === status) && (!level || u.levelCode === level)
    && `${u.title} ${u.id}`.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = paginate(found, params.page);
  const levels = [...new Set(units.flatMap((u) => (u.levelCode ? [u.levelCode] : [])))].sort();
  /** Order only makes sense against the whole group, so it is offered when no filter but the group is on. */
  const canOrder = !q && !type && !status && !level;

  const move = async (unit: Unit, by: -1 | 1) => {
    setBusy(true);
    setMessage(null);
    try {
      await adminApi.orderUnits(programId, unit.groupId, moveUnit(units.filter((u) => u.groupId === unit.groupId), unit, by));
    } catch (error) {
      setMessage(errorText(error));
    }
    await page.reload();
    setBusy(false);
  };

  return (
    <div>
      <PageHeader route={`/admin/courses/${programId}`} title={program?.name ?? "Nội dung khoá"} purpose="Bài học và bài thẻ của khoá, theo nhóm."
        actions={
          <>
            {canAdd || canAddCards ? <Link href={`/admin/courses/${programId}/import`} className="btn btn-secondary">Nhập file</Link> : null}
            {canAddCards ? <Link href={`/admin/courses/${programId}/cards/new`} className="btn btn-secondary">+ Bài thẻ mới</Link> : null}
            {canAdd ? <Link href={`${unitPath(programId, NEW_UNIT)}/info`} className="btn">+ Bài học mới</Link> : null}
          </>
        } />
      <ProgramTabs programId={programId} current="content" />
      <div className="adm-filters">
        <input type="search" value={q} maxLength={80} onChange={(e) => params.set({ q: e.target.value })} placeholder="Tìm theo tên bài…" aria-label="Tìm bài" />
        <SelectFilter label="Nhóm" all="Nhóm: Tất cả" value={group} options={(program?.groups ?? []).map((g) => [g.id, g.name] as const)} onChange={(value) => params.set({ group: value })} />
        <SelectFilter label="Loại" all="Loại: Tất cả" value={type} options={Object.entries(TYPE_LABEL)} onChange={(value) => params.set({ type: value })} />
        <SelectFilter label="Trạng thái" all="Trạng thái: Tất cả" value={status} options={Object.entries(UNIT_STATUS_LABEL)} onChange={(value) => params.set({ status: value })} />
        <SelectFilter label="Trình độ" all="Trình độ: Tất cả" value={level} options={levels.map((l) => [l, l] as const)} onChange={(value) => params.set({ level: value })} />
      </div>
      {message ? <p role="alert" className="adm-error">{message}</p> : null}
      {page.failed ? <LoadFailed what="nội dung khoá" onRetry={() => void page.reload()} />
        : page.data === null ? <p className="empty">Đang tải…</p>
        : found.length === 0 ? (params.filtered ? <NoMatch onClear={params.reset}>Không có bài nào khớp.</NoMatch> : <p className="empty">Khoá chưa có bài nào.</p>)
        : (
          <>
            {(program?.groups ?? []).map((g) => {
              const rows = shown.items.filter((u) => u.groupId === g.id);
              const all = units.filter((u) => u.groupId === g.id);
              if (rows.length === 0) return null;
              return (
                <section key={g.id} className="adm-unit-group" aria-label={g.name}>
                  <h2>{g.name} <small className="muted">({all.length})</small></h2>
                  <div className="table-scroll">
                    <table className="adm-table">
                      <thead><tr><th>Bài</th><th>Loại</th><th>Trình độ</th><th>Trạng thái</th>{canOrder ? <th>Thứ tự</th> : null}</tr></thead>
                      <tbody>
                        {rows.map((u) => (
                          <tr key={`${u.type}:${u.id}`}>
                            <td><Link href={unitHref(programId, u)}>{u.title || u.id}</Link></td>
                            <td>{TYPE_LABEL[u.type]}</td>
                            <td>{u.levelCode ?? "—"}</td>
                            <td><span className={`adm-status ${BADGE[u.status] ?? "adm-draft"}`}>{UNIT_STATUS_LABEL[u.status]}</span></td>
                            {canOrder ? (
                              <td className="adm-actions">
                                <button type="button" className="btn btn-secondary" aria-label={`Đưa ${u.title || u.id} lên`} disabled={busy || all[0]?.id === u.id} onClick={() => void move(u, -1)}>↑</button>
                                <button type="button" className="btn btn-secondary" aria-label={`Đưa ${u.title || u.id} xuống`} disabled={busy || all.at(-1)?.id === u.id} onClick={() => void move(u, 1)}>↓</button>
                              </td>
                            ) : null}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              );
            })}
            <Pager page={shown.page} total={shown.total} pageSize={shown.pageSize} noun="bài" onPage={params.setPage} />
          </>
        )}
    </div>
  );
};
