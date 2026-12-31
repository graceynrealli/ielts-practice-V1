"use client";

import { ADMIN_PAGE_SIZE } from "@ielts/shared";
import { useEffect, useRef, useState, type ReactNode } from "react";

export { ADMIN_PAGE_SIZE };
/** How long typing must pause before a server search is sent. */
const SEARCH_DELAY_MS = 300;
const PAGE_PARAM = "page";

type Values = Record<string, string>;

const pageFrom = (raw: string | null): number => {
  const page = Number(raw);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

/**
 * Search text, filters and page number of a list, kept in the address so reload and back keep them.
 * `defaults` names the filters and must be a constant. Changing a filter goes back to page 1.
 */
export const useListParams = <T extends Values>(defaults: T) => {
  const [state, setState] = useState<{ values: T; page: number; ready: boolean }>({ values: defaults, page: 1, ready: false });

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const values = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, query.get(key) ?? value])) as T;
    setState({ values, page: pageFrom(query.get(PAGE_PARAM)), ready: true });
  }, [defaults]);

  const write = (values: T, page: number) => {
    setState({ values, page, ready: true });
    const query = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(values)) {
      if (value === defaults[key]) query.delete(key);
      else query.set(key, value);
    }
    if (page > 1) query.set(PAGE_PARAM, String(page));
    else query.delete(PAGE_PARAM);
    const search = query.toString();
    window.history.replaceState(null, "", search ? `${window.location.pathname}?${search}` : window.location.pathname);
  };

  return {
    values: state.values,
    page: state.page,
    /** False until the address has been read: do not ask the server before that. */
    ready: state.ready,
    filtered: Object.entries(state.values).some(([key, value]) => value !== defaults[key]),
    set: (patch: Partial<T>) => write({ ...state.values, ...patch }, 1),
    setPage: (page: number) => write(state.values, page),
    reset: () => write(defaults, 1),
  };
};

/**
 * One page of a list the server searches and filters. `key` identifies the request; a change of `search`
 * waits until typing pauses, and an answer to an older request is dropped.
 */
export const useServerList = <T,>(ready: boolean, search: string, key: string, load: () => Promise<T>) => {
  const [state, setState] = useState<{ data: T | null; failed: boolean; key: string | null }>({ data: null, failed: false, key: null });
  const [version, setVersion] = useState(0);
  const asked = useRef<string | null>(null);
  const latest = useRef(load);
  latest.current = load;

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    const delay = asked.current !== null && asked.current !== search ? SEARCH_DELAY_MS : 0;
    const timer = setTimeout(() => {
      asked.current = search;
      latest
        .current()
        .then((data) => alive && setState({ data, failed: false, key }))
        .catch(() => alive && setState((s) => ({ ...s, failed: true, key })));
    }, delay);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [ready, search, key, version]);

  return {
    data: state.data,
    failed: state.failed,
    /** True while the data on screen answers an earlier request. */
    stale: state.key !== key,
    reload: () => setVersion((v) => v + 1),
  };
};

/** A page past the end (a shared address, or the last row just left it) moves to the last page. */
export const useLastPage = (data: { items: readonly unknown[]; total: number; page: number; pageSize: number } | null, page: number, setPage: (page: number) => void) => {
  const go = useRef(setPage);
  go.current = setPage;
  useEffect(() => {
    if (data && data.page === page && data.items.length === 0 && data.total > 0 && page > 1) go.current(Math.ceil(data.total / data.pageSize));
  }, [data, page]);
};

/** Cuts one page out of a list already loaded in full. A page past the end shows the last one. */
export const paginate = <T,>(items: readonly T[], page: number, pageSize = ADMIN_PAGE_SIZE) => {
  const current = Math.min(page, Math.max(1, Math.ceil(items.length / pageSize)));
  return { items: items.slice((current - 1) * pageSize, current * pageSize), page: current, total: items.length, pageSize };
};

type PagerProps = { page: number; total: number; pageSize: number; noun: string; disabled?: boolean; onPage: (page: number) => void };

export const Pager = ({ page, total, pageSize, noun, disabled = false, onPage }: PagerProps) => {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="adm-pager">
      <span className="muted">{`Trang ${page}/${pages} · ${total} ${noun}`}</span>
      <span className="adm-actions">
        <button type="button" className="btn btn-secondary" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>Trước</button>
        <button type="button" className="btn btn-secondary" disabled={disabled || page >= pages} onClick={() => onPage(page + 1)}>Sau</button>
      </span>
    </div>
  );
};

type SelectFilterProps = { label: string; all: string; value: string; options: readonly (readonly [string, string])[]; onChange: (value: string) => void };

/** A filter whose empty value means "no filter". */
export const SelectFilter = ({ label, all, value, options, onChange }: SelectFilterProps) => (
  <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
    <option value="">{all}</option>
    {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select>
);

/** Shown when filters leave nothing: says so and offers the way out. */
export const NoMatch = ({ children, onClear }: { children: ReactNode; onClear: () => void }) => (
  <div className="empty">
    <p>{children}</p>
    <button type="button" className="btn btn-secondary" onClick={onClear}>Xoá bộ lọc</button>
  </div>
);
