import { describe, expect, it } from "vitest";
import { banChuStartError } from "./ban-chu-client";
import { GameApiError } from "./client";

describe("banChuStartError", () => {
  it("offers a retry only when retrying can help", () => {
    expect(banChuStartError(new GameApiError(409, "x"))).toEqual({ text: "Chưa đủ từ cho game này.", retry: false });
    expect(banChuStartError(new GameApiError(404, "x")).retry).toBe(false);
    expect(banChuStartError(new Error("offline")).retry).toBe(true);
  });
});
