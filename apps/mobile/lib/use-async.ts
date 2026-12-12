import { useCallback, useEffect, useState } from "react";

export type AsyncState<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

/** Runs `load` on mount and whenever `load` changes; `retry` runs it again. Ignores stale results. */
export const useAsync = <T,>(load: () => Promise<T>): { state: AsyncState<T>; retry: () => void } => {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    load().then(
      (data) => !cancelled && setState({ status: "ready", data }),
      () => !cancelled && setState({ status: "error" }),
    );
    return () => {
      cancelled = true;
    };
  }, [load, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
};

/** Two blocks as one: error if either failed, loading until both are ready. */
export const combineAsync = <A, B>(a: AsyncState<A>, b: AsyncState<B>): AsyncState<[A, B]> => {
  if (a.status === "error" || b.status === "error") return { status: "error" };
  if (a.status === "loading" || b.status === "loading") return { status: "loading" };
  return { status: "ready", data: [a.data, b.data] };
};
