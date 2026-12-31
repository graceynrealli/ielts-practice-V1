"use client";

import { topicInputSchema, type TopicList } from "@ielts/shared";
import { useCallback, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import { useCan } from "./admin-shell";
import { NoMatch, Pager, paginate, useListParams } from "./list-controls";
import { errorText, LoadFailed, useLoad } from "./load-state";
import { PageHeader } from "./page-header";

const FILTERS = { q: "" };

type Row = { id: number; key: string; name: string; wordCount: number; saved: boolean };

const TopicsForm = ({ list, onSaved }: { list: TopicList; onSaved: () => void }) => {
  const params = useListParams(FILTERS);
  const [rows, setRows] = useState<Row[]>(() => list.topics.map((t, id) => ({ ...t, id, saved: true })));
  const [added, setAdded] = useState({ key: "", name: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const needle = params.values.q.trim().toLowerCase();
  // A row just added stays on screen whatever was searched.
  const page = paginate(rows.filter((r) => !r.saved || `${r.key} ${r.name}`.toLowerCase().includes(needle)), params.page);
  const changed = JSON.stringify(rows.map(({ key, name }) => [key, name])) !== JSON.stringify(list.topics.map(({ key, name }) => [key, name]));

  const add = () => {
    const parsed = topicInputSchema.safeParse(added);
    if (!parsed.success) return setMessage(parsed.error.issues[0]?.message ?? "Chưa đúng.");
    if (rows.some((r) => r.key === parsed.data.key)) return setMessage("Mã chủ đề bị trùng.");
    setMessage(null);
    setRows([{ ...parsed.data, id: Math.max(-1, ...rows.map((r) => r.id)) + 1, wordCount: 0, saved: false }, ...rows]);
    setAdded({ key: "", name: "" });
    params.set({ q: "" });
  };
  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await adminApi.saveTopics({ rowVersion: list.rowVersion, topics: rows.map(({ key, name }) => ({ key, name })) });
      onSaved();
    } catch (error) {
      setMessage(errorText(error));
      setBusy(false);
    }
  };

  return (
    <>
      <form className="adm-card adm-inline" aria-label="Thêm chủ đề" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <label className="field adm-field"><span>Mã (chữ a-z)</span>
          <input type="text" value={added.key} maxLength={30} onChange={(e) => setAdded({ ...added, key: e.target.value })} />
        </label>
        <label className="field adm-field"><span>Tên chủ đề mới</span>
          <input type="text" value={added.name} maxLength={40} onChange={(e) => setAdded({ ...added, name: e.target.value })} />
        </label>
        <button type="submit" className="btn btn-secondary">Thêm vào danh sách</button>
      </form>
      <div className="adm-filters">
        <input type="search" value={params.values.q} maxLength={80} onChange={(e) => params.set({ q: e.target.value })} placeholder="Tìm theo tên hoặc mã…" aria-label="Tìm chủ đề" />
      </div>
      {message ? <p role="alert" className="adm-error">{message}</p> : null}
      {page.total === 0 ? <NoMatch onClear={params.reset}>Không có chủ đề nào khớp.</NoMatch> : (
        <>
          <div className="table-scroll">
            <table className="adm-table">
              <thead><tr><th>Mã</th><th>Tên</th><th>Số từ</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
              <tbody>
                {page.items.map((row) => (
                  <tr key={row.id}>
                    <td>{row.key}</td>
                    <td><input type="text" aria-label={`Tên của ${row.key}`} value={row.name} maxLength={40}
                      onChange={(e) => setRows(rows.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r)))} /></td>
                    <td>{row.wordCount}</td>
                    <td><button type="button" className="btn btn-red" aria-label={`Bỏ ${row.key}`} disabled={row.wordCount > 0}
                      onClick={() => setRows(rows.filter((r) => r.id !== row.id))}>Bỏ</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page.page} total={page.total} pageSize={page.pageSize} noun="chủ đề" onPage={params.setPage} />
        </>
      )}
      <div className="adm-course-form-actions">
        <button type="button" className="btn" disabled={busy || !changed} onClick={() => void save()}>Lưu danh sách chủ đề</button>
      </div>
    </>
  );
};

export const Topics = () => {
  const canRead = useCan("vocab.read");
  const canManage = useCan("program.manage");
  const list = useLoad(useCallback(() => adminApi.topics(), []));

  if (!canRead || !canManage) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;
  return (
    <div>
      <PageHeader route="/admin/config/topics" title="Chủ đề từ" purpose="Chủ đề dùng để xếp từ trong kho." />
      <p className="muted">Chủ đề đang có từ thì không bỏ được.</p>
      {list.failed ? <LoadFailed what="chủ đề" onRetry={() => void list.reload()} />
        : list.data === null ? <p className="empty">Đang tải…</p>
        : <TopicsForm key={list.data.rowVersion} list={list.data} onSaved={() => void list.reload()} />}
    </div>
  );
};
