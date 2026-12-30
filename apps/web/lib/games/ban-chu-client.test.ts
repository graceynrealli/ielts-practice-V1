import { afterEach, describe, expect, it, vi } from "vitest";
import { banChuStartError, completeBanChu } from "./ban-chu-client";
import { GameApiError } from "./client";

describe("banChuStartError", () => {
  it("offers a retry only when retrying can help", () => {
    expect(banChuStartError(new GameApiError(409, "x"))).toEqual({ text: "Chưa đủ từ cho game này.", retry: false });
    expect(banChuStartError(new GameApiError(404, "x")).retry).toBe(false);
    expect(banChuStartError(new Error("offline")).retry).toBe(true);
  });
});

describe("completeBanChu", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it("tells the API this build takes XP above the old limit", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);
    await completeBanChu("r", ["a"], ["a", "b"]);
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body as string)).toMatchObject({ correctWordIds: ["a"], supportsConfiguredXp: true });
  });
});
