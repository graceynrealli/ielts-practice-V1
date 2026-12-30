import { describe, expect, it, vi } from "vitest";
import { LOGIN_MAX_RETRIES, LOGIN_RETRY_DELAY_MS, LOGIN_SLOW_AFTER_MS, sendWithWakeRetry } from "./login-retry";

const reply = (status: number) => new Response(null, { status });
const noSleep = () => Promise.resolve();

describe("sendWithWakeRetry", () => {
  it("returns the first answer when the API is awake", async () => {
    const send = vi.fn(async () => reply(200));
    const onWaking = vi.fn();
    expect((await sendWithWakeRetry(send, { onWaking, sleep: noSleep })).status).toBe(200);
    expect(send).toHaveBeenCalledTimes(1);
    expect(onWaking).not.toHaveBeenCalled();
  });

  it.each([503, 504])("retries after %i until the API answers", async (status) => {
    const answers = [reply(status), reply(status), reply(200)];
    const sleep = vi.fn(noSleep);
    const onWaking = vi.fn();
    const res = await sendWithWakeRetry(async () => answers.shift() ?? reply(500), { onWaking, sleep });
    expect(res.status).toBe(200);
    expect(sleep.mock.calls).toEqual([[LOGIN_RETRY_DELAY_MS], [LOGIN_RETRY_DELAY_MS]]);
    expect(onWaking).toHaveBeenCalledTimes(1);
  });

  it.each([401, 429, 500, 502])("does not retry %i", async (status) => {
    const send = vi.fn(async () => reply(status));
    expect((await sendWithWakeRetry(send, { sleep: noSleep })).status).toBe(status);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("gives up after the retry limit and returns the last answer", async () => {
    const send = vi.fn(async () => reply(503));
    expect((await sendWithWakeRetry(send, { sleep: noSleep })).status).toBe(503);
    expect(send).toHaveBeenCalledTimes(LOGIN_MAX_RETRIES + 1);
  });

  it("reports waking while one slow request is still pending", async () => {
    vi.useFakeTimers();
    try {
      let answer: (r: Response) => void = () => undefined;
      const onWaking = vi.fn();
      const done = sendWithWakeRetry(() => new Promise<Response>((resolve) => (answer = resolve)), { onWaking });
      await vi.advanceTimersByTimeAsync(LOGIN_SLOW_AFTER_MS);
      expect(onWaking).toHaveBeenCalledTimes(1);
      answer(reply(200));
      await done;
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops retrying once the login is cancelled", async () => {
    const controller = new AbortController();
    const send = vi.fn(async () => reply(503));
    const sleep = async () => controller.abort();
    await expect(sendWithWakeRetry(send, { sleep, signal: controller.signal })).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("drops an answer that arrives after the login is cancelled", async () => {
    const controller = new AbortController();
    const send = async () => {
      controller.abort();
      return reply(200);
    };
    await expect(sendWithWakeRetry(send, { signal: controller.signal })).rejects.toThrow();
  });
});
