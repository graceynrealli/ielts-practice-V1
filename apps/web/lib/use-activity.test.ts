import { describe, expect, it, vi } from "vitest";
import { createActivityStore, type Activity } from "./use-activity";

const loaded = (streak: number): Activity => ({ ready: true, signedIn: true, streak, attemptsCount: 1, attemptDates: [], totalXp: 0, xpByDifficulty: null });

describe("activity store", () => {
  it("loads once however many readers ask", async () => {
    const fetchActivity = vi.fn(async () => loaded(3));
    const store = createActivityStore(fetchActivity);
    store.ensureLoaded();
    store.ensureLoaded();
    store.ensureLoaded();
    await vi.waitFor(() => expect(store.getState().ready).toBe(true));
    store.ensureLoaded();
    expect(fetchActivity).toHaveBeenCalledTimes(1);
  });

  it("a refresh during a load runs once more, not once per caller", async () => {
    let n = 0;
    const fetchActivity = vi.fn(async () => loaded(++n));
    const store = createActivityStore(fetchActivity);
    const first = store.refresh();
    void store.refresh();
    void store.refresh();
    await first;
    expect(fetchActivity).toHaveBeenCalledTimes(2);
    expect(store.getState().streak).toBe(2);
  });

  it("tells subscribers", async () => {
    const store = createActivityStore(async () => loaded(1));
    const seen = vi.fn();
    const off = store.subscribe(seen);
    await store.refresh();
    off();
    await store.refresh();
    expect(seen).toHaveBeenCalledTimes(1);
  });
});

describe("activity store patch", () => {
  it("shows a new total at once and tells subscribers", async () => {
    const store = createActivityStore(async () => loaded(1));
    await store.refresh();
    const seen: Array<number | null> = [];
    store.subscribe(() => seen.push(store.getState().totalXp));
    store.patch({ totalXp: 30 });
    expect(store.getState().totalXp).toBe(30);
    expect(seen).toEqual([30]);
  });
});
