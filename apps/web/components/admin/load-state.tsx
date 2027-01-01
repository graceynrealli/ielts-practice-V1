"use client";

import { useCallback, useEffect, useState } from "react";
import { Conflict, ValidationFailed } from "../../lib/admin-api";

/** Loads one thing for an admin screen. `load` must be stable (useCallback). */
export const useLoad = <T,>(load: () => Promise<T>) => {
  const [state, setState] = useState<{ data: T | null; failed: boolean }>({ data: null, failed: false });
  const reload = useCallback(async () => {
    try {
      const data = await load();
      setState({ data, failed: false });
    } catch {
      setState((s) => ({ ...s, failed: true }));
    }
  }, [load]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { ...state, reload, set: (data: T) => setState({ data, failed: false }) };
};

/** What to tell the person when a save fails: the API's own words when it sent some. */
export const errorText = (error: unknown): string => {
  if (error instanceof ValidationFailed) return error.errors.map((e) => e.message).join(". ");
  // A 403 that says why carries `reason`.
  if (typeof error === "object" && error !== null && "reason" in error && typeof error.reason === "string") return error.reason;
  if (!(error instanceof Conflict)) return "Không lưu được. Thử lại.";
  const count = (error.body as { unitCount?: unknown } | null)?.unitCount;
  return typeof count === "number" ? `${error.message} (${count} bài)` : error.message;
};

export const LoadFailed = ({ what, onRetry }: { what: string; onRetry: () => void }) => (
  <div className="empty">
    <p>Không tải được {what}.</p>
    <button type="button" className="btn btn-secondary" onClick={onRetry}>Thử lại</button>
  </div>
);
