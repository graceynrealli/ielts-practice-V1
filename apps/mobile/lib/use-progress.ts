import { chooseSource, type DataSource } from "@ielts/shared";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { api } from "./api";
import { loadAttempts, loadProgress, loadStreakDays, loadXp } from "./me-data";
import { useSession } from "./session";
import { deviceStore } from "./storage";
import { useAsync, type AsyncState } from "./use-async";

const never = <T,>(): Promise<T> => new Promise<T>(() => {});

/**
 * Runs `load` for the right source once the saved session was checked; reloads when the tab regains focus
 * or a result was saved. Each caller is its own block: one failing does not hide the others.
 */
const useSourceBlock = <T,>(load: (source: DataSource) => Promise<T>): { state: AsyncState<T>; retry: () => void; source: DataSource | null } => {
  const { ready, user, saveStatus, pending, notice, savedCount } = useSession();
  const source = ready ? chooseSource(user !== null) : null;
  const [tick, setTick] = useState(0);
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) first.current = false;
      else setTick((n) => n + 1);
    }, []),
  );
  // user id, not the object: a new object for the same account must not reload.
  const userId = user?.id ?? null;
  const run = useCallback(
    () => (source ? load(source) : never<T>()),
    [source, userId, tick, saveStatus, pending, notice, savedCount],
  );
  const { state, retry } = useAsync(run);
  return { state, retry, source };
};

export const useProgressBlock = () => useSourceBlock((s) => loadProgress(s, deviceStore, api));
export const useAttemptsBlock = () => useSourceBlock((s) => loadAttempts(s, deviceStore, api));
export const useStreakBlock = () => useSourceBlock((s) => loadStreakDays(s, deviceStore, api, new Date()));
export const useXpBlock = () => {
  const { user } = useSession();
  const userId = user?.id ?? null;
  return useSourceBlock((s) => loadXp(s, deviceStore, api, userId));
};
