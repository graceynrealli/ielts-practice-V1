import { describe, expect, it, vi } from "vitest";

const order: string[] = [];
vi.mock("./me-cache", () => ({ forgetMyData: () => void order.push("forget") }));
vi.mock("./session", () => ({
  fetchProgressStrict: async () => (order.push("read"), []),
  putProgressOnline: vi.fn(),
  postAttemptOnline: vi.fn(),
  fetchTotalXp: vi.fn(),
}));
vi.mock("./merge-guest", () => ({
  PROGRESS_CHANGED_EVENT: "changed",
  claimQueue: vi.fn(),
  mergeGuestIntoAccount: async (_: unknown, api: { fetchProgress: () => Promise<unknown> }) => {
    await api.fetchProgress();
    return { status: "none" };
  },
}));

describe("syncAccount", () => {
  it("reads the server, not a shared answer, before merging guest data", async () => {
    vi.stubGlobal("window", { localStorage: {} });
    const { syncAccount } = await import("./account-sync");
    await syncAccount({ id: "u1" } as never);
    expect(order).toEqual(["forget", "read"]);
    vi.unstubAllGlobals();
  });
});
