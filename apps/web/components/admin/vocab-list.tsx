"use client";

import {
  VOCAB_LEVELS,
  vocabStatusSchema,
  type AdminVocabPage,
  type AdminVocabWord,
  type VocabBulkAction,
  type VocabLevel,
  type VocabStatus,
} from "@ielts/shared";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { adminApi } from "../../lib/admin-api";
import {
  bulkReport,
  hasVocabFilter,
  pageCount,
  playableIn,
  VOCAB_POS_LABEL,
  VOCAB_STATUS_LABEL,
  vocabListQuery,
  type VocabListFilter,
} from "../../lib/vocab-list";
import { useCan } from "./admin-shell";
import { NoMatch, useListParams } from "./list-controls";
import { PageHeader } from "./page-header";
import { useVocabChoices, type Choice } from "./vocab-choices";

const SEARCH_DELAY_MS = 300;
const MAX_SEARCH_LENGTH = 80;
const FILTERS = { q: "", level: "", topic: "", status: "", unreviewed: "", program: "" };

export const VocabList = () => {
  const canRead = useCan("vocab.read");
  const canPublish = useCan("vocab.publish");
  const canEdit = useCan("vocab.edit");
  const params = useListParams(FILTERS);
  const { values, page } = params;
  const filter: VocabListFilter = {
    q: values.q,
    level: values.level as VocabLevel | "",
    topic: values.topic,
    status: values.status as VocabStatus | "",
    unreviewed: values.unreviewed === "true",
    program: values.program,
  };
  const { topics, programs } = useVocabChoices();
  const [search, setSearch] = useState("");
  // The box follows the address when it is read, or changed by back and forward.
  useEffect(() => setSearch(values.q), [values.q]);
  const [data, setData] = useState<AdminVocabPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<{ done: string; failed: string[] } | null>(null);
  const [actionError, setActionError] = useState(false);
  // Only the answer to the latest request is shown, whatever order they come back in.
  const request = useRef(0);
  const [reloadKey, setReloadKey] = useState(0);
  // The query whose words are on screen; null while they are being read again.
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null);
  const query = vocabListQuery(filter, page);

  const load = useCallback(async () => {
    const id = ++request.current;
    try {
      const next = await adminApi.vocab(query);
      if (id !== request.current) return;
      setFailed(false);
      // A bulk action can empty the last page of a filtered list.
      if (next.items.length === 0 && next.page > 1) params.setPage(pageCount(next.total, next.pageSize));
      else {
        setData(next);
        setLoadedQuery(query);
      }
    } catch {
      if (id === request.current) setFailed(true);
    }
  }, [query]);

  useEffect(() => {
    if (canRead && params.ready) void load();
  }, [canRead, params.ready, load, reloadKey]);

  // Goes through the effect so that it always reads the filter and page chosen now.
  const reload = () => {
    setLoadedQuery(null);
    setReloadKey((key) => key + 1);
  };

  /** A new filter or page shows other words, so the selection and the last report no longer apply. */
  const forget = () => {
    setSelected([]);
    setReport(null);
    setActionError(false);
  };
  const show = (next: Partial<typeof FILTERS>) => {
    forget();
    params.set(next);
  };
  const turn = (next: number) => {
    forget();
    params.setPage(next);
  };

  useEffect(() => {
    if (busy || search === filter.q) return;
    const timer = setTimeout(() => show({ q: search }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [busy, search, filter.q]);

  if (!canRead) return <p className="empty">Bạn chưa được cấp quyền vào mục này.</p>;

  const items = data?.items ?? [];
  const chosen = items.filter((word) => selected.includes(word.id));
  const allChosen = items.length > 0 && chosen.length === items.length;
  // Words from an earlier filter, or with old versions, must not be acted on.
  const locked = busy || loadedQuery !== query;

  const clear = () => {
    setSearch("");
    forget();
    params.reset();
  };

  const act = async (action: VocabBulkAction) => {
    setBusy(true);
    setReport(null);
    setActionError(false);
    try {
      const result = await adminApi.vocabBulk(action, chosen.map(({ id, rowVersion }) => ({ id, rowVersion })));
      setReport(bulkReport(action, result, chosen));
    } catch {
      // Each word is saved on its own, so some may have changed before the failure.
      setActionError(true);
    } finally {
      setSelected([]);
      reload();
      setBusy(false);
    }
  };

  return (
    <div className="adm-vocab">
      <PageHeader
        route="/admin/vocab"
        title="Kho từ cho game"
        purpose="Từ dùng trong các trò chơi từ vựng."
        actions={canEdit ? (
          <>
            <Link className="btn btn-secondary" href="/admin/vocab/import">Nhập CSV</Link>
            <Link className="btn" href="/admin/vocab/new">+ Thêm từ</Link>
          </>
        ) : null}
      />
      {data && (
        <ul className="adm-vocab-totals" aria-label="Số từ đang đăng theo cấp">
          {VOCAB_LEVELS.map((level) => (
            <li key={level} className={data.publishedByLevel[level] > 0 ? "adm-status adm-published" : "adm-status"}>
              {level}: {data.publishedByLevel[level]} đang đăng
            </li>
          ))}
        </ul>
      )}
      <div className="adm-filters">
        <input type="search" value={search} maxLength={MAX_SEARCH_LENGTH} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo từ hoặc nghĩa…" aria-label="Tìm từ" />
        <select aria-label="Khoá" disabled={busy} value={filter.program} onChange={(e) => show({ program: e.target.value })}>
          <option value="">Khoá: Tất cả</option>
          {programs.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select aria-label="Cấp" disabled={busy} value={filter.level} onChange={(e) => show({ level: e.target.value })}>
          <option value="">Cấp: Tất cả</option>
          {VOCAB_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
        </select>
        <select aria-label="Chủ đề" disabled={busy} value={filter.topic} onChange={(e) => show({ topic: e.target.value })}>
          <option value="">Chủ đề: Tất cả</option>
          {topics.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select aria-label="Trạng thái" disabled={busy} value={filter.status} onChange={(e) => show({ status: e.target.value })}>
          <option value="">Trạng thái: Tất cả</option>
          {vocabStatusSchema.options.map((status) => <option key={status} value={status}>{VOCAB_STATUS_LABEL[status]}</option>)}
        </select>
        <label className="adm-vocab-check">
          <input type="checkbox" disabled={busy} checked={filter.unreviewed} onChange={(e) => show({ unreviewed: e.target.checked ? "true" : "" })} /> Chưa rà
        </label>
      </div>

      {report && (
        <div role="status">
          <p className="adm-ok">{report.done}</p>
          {report.failed.length > 0 && (
            <div className="adm-error">
              Không làm được {report.failed.length} từ:
              <ul>{report.failed.map((line) => <li key={line}>{line}</li>)}</ul>
            </div>
          )}
        </div>
      )}
      {actionError && <p className="adm-error" role="alert">Thao tác bị gián đoạn, một số từ có thể đã được xử lý. Kiểm tra danh sách rồi thử lại.</p>}

      {failed ? (
        <p className="empty">
          Không tải được danh sách từ.
          <button type="button" className="btn btn-secondary btn-small" onClick={reload}>Thử lại</button>
        </p>
      ) : !data ? (
        <p className="empty">Đang tải…</p>
      ) : items.length === 0 ? (
        hasVocabFilter(filter) ? <NoMatch onClear={clear}>Không có từ khớp.</NoMatch> : <p className="empty">Không có từ nào.</p>
      ) : (
        <>
          <div className="table-scroll adm-vocab-scroll">
            <table className="adm-table">
              <thead>
                <tr>
                  {canPublish && (
                    <th>
                      <input type="checkbox" aria-label="Chọn mọi từ trong trang" disabled={locked} checked={allChosen} onChange={() => setSelected(allChosen ? [] : items.map((w) => w.id))} />
                    </th>
                  )}
                  <th>Từ</th><th>Nghĩa</th><th>Loại</th><th>Cấp</th><th>Chủ đề</th>
                  {/* Reviewing needs the sentence; otherwise it only widens the table. */}
                  {filter.unreviewed && <th>Câu ví dụ</th>}
                  <th>Trạng thái</th><th>Đã rà</th><th>Chơi trong</th>
                </tr>
              </thead>
              <tbody>
                {items.map((word) => (
                  <VocabRow
                    key={word.id}
                    word={word}
                    topics={topics}
                    selectable={canPublish}
                    disabled={locked}
                    selected={selected.includes(word.id)}
                    showExample={filter.unreviewed}
                    onToggle={() => setSelected((ids) => (ids.includes(word.id) ? ids.filter((id) => id !== word.id) : [...ids, word.id]))}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {canPublish && chosen.length > 0 && (
            <div className="adm-vocab-actions">
              <span>Đã chọn <b>{chosen.length}</b> từ</span>
              <span className="adm-inline">
                <button type="button" className="btn btn-secondary btn-small" disabled={locked} onClick={() => void act("hide")}>Ẩn</button>
                <button type="button" className="btn btn-secondary btn-small" disabled={locked} onClick={() => void act("publish")}>Xuất bản</button>
                <button type="button" className="btn btn-small" disabled={locked} onClick={() => void act("review")}>Đánh dấu đã rà</button>
              </span>
            </div>
          )}

          <div className="adm-bar adm-vocab-pages">
            <span className="muted">Trang {data.page}/{pageCount(data.total, data.pageSize)} · {data.total} từ</span>
            <span className="adm-inline">
              <button type="button" className="btn btn-secondary btn-small" disabled={locked || data.page <= 1} onClick={() => turn(data.page - 1)}>Trước</button>
              <button type="button" className="btn btn-secondary btn-small" disabled={locked || data.page >= pageCount(data.total, data.pageSize)} onClick={() => turn(data.page + 1)}>Sau</button>
            </span>
          </div>
        </>
      )}
    </div>
  );
};

type VocabRowProps = { word: AdminVocabWord; topics: readonly Choice[]; selectable: boolean; selected: boolean; disabled: boolean; showExample: boolean; onToggle: () => void };

const VocabRow = ({ word, topics, selectable, selected, disabled, showExample, onToggle }: VocabRowProps) => (
  <tr>
    {selectable && (
      <td><input type="checkbox" aria-label={`Chọn ${word.word}`} checked={selected} disabled={disabled} onChange={onToggle} /></td>
    )}
    <th scope="row"><Link href={`/admin/vocab/${encodeURIComponent(word.id)}`}>{word.word}</Link></th>
    <td>{word.meaningVi}</td>
    <td>{word.pos ? (VOCAB_POS_LABEL[word.pos] ?? word.pos) : "—"}</td>
    <td>{word.level ?? "—"}</td>
    <td>{word.topic ? (topics.find(([key]) => key === word.topic)?.[1] ?? word.topic) : "—"}</td>
    {showExample && <td lang="en">{word.exampleEn}</td>}
    <td><span className={`adm-status adm-${word.status}`}>{VOCAB_STATUS_LABEL[word.status]}</span></td>
    {/* The name is empty when the reviewer's account is gone. */}
    <td>{word.reviewedBy ? word.reviewedBy.name || "Đã rà" : <span className="muted">Chưa</span>}</td>
    <td className="muted">{playableIn(word.word)}</td>
  </tr>
);
