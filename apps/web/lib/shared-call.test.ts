import { describe, expect, it } from "vitest";
import { sharedCall } from "./shared-call";

describe("sharedCall", () => {
  it("runs once for callers that overlap", async () => {
    let runs = 0;
    const call = sharedCall(async () => ++runs, 1000);
    expect(await Promise.all([call(), call(), call()])).toEqual([1, 1, 1]);
    expect(runs).toBe(1);
  });

  it("reuses the result until the ttl passes, then runs again", async () => {
    let runs = 0;
    let t = 0;
    const call = sharedCall(async () => ++runs, 1000, () => t);
    await call();
    t = 999;
    await call();
    expect(runs).toBe(1);
    t = 1001;
    expect(await call()).toBe(2);
  });

  it("does not keep a failure", async () => {
    let runs = 0;
    const call = sharedCall(async () => {
      runs += 1;
      if (runs === 1) throw new Error("down");
      return runs;
    }, 1000);
    await expect(call()).rejects.toThrow("down");
    expect(await call()).toBe(2);
  });

  it("reset forces a fresh call", async () => {
    let runs = 0;
    const call = sharedCall(async () => ++runs, 1000);
    await call();
    call.reset();
    expect(await call()).toBe(2);
  });
});
