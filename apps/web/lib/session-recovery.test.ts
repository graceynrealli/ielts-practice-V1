import type { Me } from "@ielts/shared";
import { describe, expect, it, vi } from "vitest";
import { createSessionRecovery } from "./session-recovery";

const me: Me = { id: "u1", email: "a@b.c", name: "An" };

/** A session check that fails `failures` times before answering `answer`. */
const flaky = (failures: number, answer: Me | null) => {
  let calls = 0;
  return vi.fn(async (): Promise<Me | null> => {
    if (calls++ < failures) throw new Error("503");
    return answer;
  });
};

const setup = (check: () => Promise<Me | null>) => {
  const onRecovered = vi.fn();
  const onSignedOut = vi.fn();
  const sleep = vi.fn(async () => undefined);
  return { recovery: createSessionRecovery({ check, onRecovered, onSignedOut, sleep }), onRecovered, onSignedOut, sleep };
};

describe("createSessionRecovery", () => {
  it("stays quiet when the first check already answers", async () => {
    const { recovery, onRecovered, sleep } = setup(flaky(0, me));
    await recovery.run();
    expect(onRecovered).not.toHaveBeenCalled();
    expect(sleep).not.toHaveBeenCalled();
  });

  it("retries until the server answers, then reports the recovery once", async () => {
    const check = flaky(3, me);
    const { recovery, onRecovered, sleep } = setup(check);
    await recovery.run();
    expect(check).toHaveBeenCalledTimes(4);
    expect(sleep).toHaveBeenCalledWith(10_000);
    expect(onRecovered).toHaveBeenCalledTimes(1);
  });

  it("reports a signed-out session, at once or after retries", async () => {
    for (const failures of [0, 2]) {
      const { recovery, onSignedOut, onRecovered } = setup(flaky(failures, null));
      await recovery.run();
      expect(onSignedOut).toHaveBeenCalledTimes(1);
      expect(onRecovered).not.toHaveBeenCalled();
    }
  });

  it("gives up after six retries and tries again when asked (tab shown, network back)", async () => {
    const check = flaky(7, me);
    const { recovery, onRecovered } = setup(check);
    await recovery.run();
    expect(check).toHaveBeenCalledTimes(7);
    expect(onRecovered).not.toHaveBeenCalled();
    await recovery.retry();
    expect(onRecovered).toHaveBeenCalledTimes(1);
  });

  it("does nothing on retry while nothing has failed, and never runs two loops", async () => {
    const check = flaky(1, me);
    const { recovery } = setup(check);
    await recovery.retry();
    expect(check).not.toHaveBeenCalled();
    await Promise.all([recovery.run(), recovery.run()]);
    expect(check).toHaveBeenCalledTimes(2);
  });

  it("stops retrying once stopped", async () => {
    const check = flaky(5, me);
    const onRecovered = vi.fn();
    const recovery = createSessionRecovery({ check, onRecovered, onSignedOut: vi.fn(), sleep: async () => recovery.stop() });
    await recovery.run();
    expect(check).toHaveBeenCalledTimes(1);
    expect(onRecovered).not.toHaveBeenCalled();
  });
});
