// @vitest-environment jsdom
import { DEFAULT_GAME_XP_CONFIG } from "@ielts/shared";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuditEntry } from "../../lib/admin-api";
import { ACTION_LABEL, AuditLog } from "./audit-log";

const audit = vi.fn();
vi.mock("../../lib/admin-api", () => ({ adminApi: { audit: (q: unknown) => audit(q) } }));

const entry = (id: string, over: Partial<AuditEntry>): AuditEntry => ({
  id, actorId: "u1", actorName: "Linh", action: "lesson.publish", entity: "lesson", entityId: "a1-04", createdAt: "2026-12-31T00:00:00.000Z", ...over,
});
const answer = (items: AuditEntry[], total = items.length) => ({ items, total, page: 1, pageSize: 25 });
const NONE = { action: "", q: "", from: "", to: "", page: 1 };

beforeEach(() => {
  window.history.replaceState(null, "", "/admin/audit");
  audit.mockReset().mockResolvedValue(
    answer(
      [
        entry("1", {}),
        entry("2", { action: "course.hide", entity: "course", entityId: "c-1", actorName: null }),
        entry("3", {
          action: "game_xp.config.update", entity: "game_xp_config", entityId: "1",
          detail: { old: DEFAULT_GAME_XP_CONFIG, new: { ...DEFAULT_GAME_XP_CONFIG, dailyCap: 30 } },
        }),
      ],
      60,
    ),
  );
});
afterEach(cleanup);

const open = async () => {
  render(<AuditLog />);
  await screen.findByRole("table");
};

describe("AuditLog", () => {
  it("shows who did what, with old and new values", async () => {
    await open();
    expect(screen.getAllByText("Linh")).toHaveLength(2);
    expect(screen.getByText("Không rõ")).toBeTruthy();
    expect(screen.getByRole("cell", { name: "Ẩn bài từ vựng" })).toBeTruthy();
    expect(screen.getByRole("cell", { name: "Sửa XP trò chơi" })).toBeTruthy();
    expect(screen.getByText("Trần XP mỗi ngày: 20 → 30")).toBeTruthy();
  });

  it("links to the thing that changed", async () => {
    await open();
    expect(screen.getByRole("link", { name: "a1-04" }).getAttribute("href")).toBe("/admin/lessons/a1-04");
    expect(screen.getByRole("link", { name: "c-1" }).getAttribute("href")).toBe("/admin/course/lessons/c-1");
  });

  it("asks the server to search, filter and page", async () => {
    await open();
    expect(audit).toHaveBeenLastCalledWith(NONE);
    fireEvent.click(screen.getByRole("button", { name: "Sau" }));
    await waitFor(() => expect(audit).toHaveBeenLastCalledWith({ ...NONE, page: 2 }));
    fireEvent.change(screen.getByLabelText("Loại việc"), { target: { value: "lesson." } });
    fireEvent.change(screen.getByLabelText("Từ ngày"), { target: { value: "2026-12-01" } });
    fireEvent.change(screen.getByLabelText("Đến ngày"), { target: { value: "2026-12-31" } });
    fireEvent.change(screen.getByLabelText("Tìm theo mã đối tượng"), { target: { value: "a1" } });
    await waitFor(() => expect(audit).toHaveBeenLastCalledWith({ action: "lesson.", q: "a1", from: "2026-12-01", to: "2026-12-31", page: 1 }));
  });

  it("goes to the last page when the one in the address is past the end", async () => {
    window.history.replaceState(null, "", "/admin/audit?page=99");
    audit.mockImplementation(async ({ page }: { page: number }) => ({ items: page > 3 ? [] : [entry("1", {})], total: 60, page, pageSize: 25 }));
    await open();
    await waitFor(() => expect(audit).toHaveBeenLastCalledWith({ ...NONE, page: 3 }));
  });

  it("names every action the server records", () => {
    const recorded = [
      "lesson.create", "lesson.draft", "lesson.save", "lesson.submit", "lesson.publish", "lesson.rollback", "lesson.archive", "lesson.export", "lesson.import",
      "vocab.create", "vocab.update", "vocab.submit", "vocab.publish", "vocab.hide", "vocab.review",
      "course.import", "course.publish", "course.hide",
      "role.create", "role.update", "user.roles", "xp.config.update", "game.config.update", "game_xp.config.update",
    ];
    expect(recorded.filter((action) => !ACTION_LABEL[action])).toEqual([]);
  });
});
