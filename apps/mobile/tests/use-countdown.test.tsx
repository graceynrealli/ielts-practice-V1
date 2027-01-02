import { act, renderHook } from "@testing-library/react-native";
import { useCountdown } from "../lib/use-countdown";

describe("useCountdown", () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it("starts a new item full on the first render, with no stale frame", async () => {
    const onExpire = jest.fn();
    const hook = await renderHook(
      (p: { key: string; limit: number }) => useCountdown({ limit: p.limit, resetKey: p.key, running: true, onExpire }),
      { initialProps: { key: "a", limit: 20 } },
    );
    await act(async () => { jest.advanceTimersByTime(18000); });
    expect(hook.result.current.seconds).toBeLessThanOrEqual(2);
    const seen: number[] = [];
    await hook.rerender({ key: "b", limit: 30 });
    seen.push(hook.result.current.fraction);
    expect(seen[0]).toBe(1);
    expect(hook.result.current).toEqual({ seconds: 30, fraction: 1 });
  });

  it("resumes from the time left after a pause instead of starting over", async () => {
    const hook = await renderHook(
      (p: { running: boolean }) => useCountdown({ limit: 20, resetKey: "a", running: p.running, onExpire: jest.fn() }),
      { initialProps: { running: true } },
    );
    await act(async () => { jest.advanceTimersByTime(10000); });
    await hook.rerender({ running: false });
    await act(async () => { jest.advanceTimersByTime(60000); });
    await hook.rerender({ running: true });
    expect(hook.result.current.seconds).toBeLessThanOrEqual(10);
  });
});
