// @vitest-environment jsdom
import { DEFAULT_GAME_XP_CONFIG } from "@ielts/shared";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuditLog } from "./audit-log";

vi.mock("../../lib/admin-api", () => ({
  adminApi: {
    audit: () =>
      Promise.resolve({
        nextCursor: null,
        items: [
          {
            id: "a1", actorId: "u1", action: "game_xp.config.update", entity: "game_xp_config", entityId: "1", createdAt: "2026-12-31T00:00:00.000Z",
            detail: { old: DEFAULT_GAME_XP_CONFIG, new: { ...DEFAULT_GAME_XP_CONFIG, dailyCap: 30 } },
          },
        ],
      }),
  },
}));

afterEach(cleanup);

describe("AuditLog", () => {
  it("labels a game XP change and shows old and new value", async () => {
    render(<AuditLog />);
    expect(await screen.findByText("Sửa XP trò chơi")).toBeTruthy();
    expect(screen.getByText("Trần XP mỗi ngày: 20 → 30")).toBeTruthy();
  });
});
