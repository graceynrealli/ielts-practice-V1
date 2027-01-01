// @vitest-environment jsdom
import { ALL_PERMISSIONS } from "@ielts/shared";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSION_GROUPS, PERMISSION_LABEL, Roles } from "./roles";

const roles = vi.fn();
const updateRole = vi.fn();
const createRole = vi.fn();
vi.mock("../../lib/admin-api", () => ({
  adminApi: {
    roles: () => roles(),
    updateRole: (...args: unknown[]) => updateRole(...args),
    createRole: (...args: unknown[]) => createRole(...args),
  },
  Conflict: class extends Error {},
}));

vi.mock("./admin-shell", () => ({ useCan: () => true }));

const ROLES = [
  { id: "a", key: "admin", name: "Quản trị", permissions: [...ALL_PERMISSIONS] },
  { id: "e", key: "editor", name: "Soạn bài", permissions: ["lesson.edit"] },
  { id: "v", key: null, name: "Biên tập từ", permissions: [] },
];

beforeEach(() => {
  roles.mockReset().mockResolvedValue(ROLES);
  updateRole.mockReset().mockResolvedValue(undefined);
  createRole.mockReset().mockResolvedValue(undefined);
});
afterEach(cleanup);

const box = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement;
const open = async () => {
  render(<Roles />);
  await screen.findByRole("table");
};

describe("Roles", () => {
  it("lists every permission exactly once across the groups", () => {
    expect(PERMISSION_GROUPS.flatMap((g) => g.permissions).sort()).toEqual([...ALL_PERMISSIONS].sort());
  });

  it("has one column per role and keeps the admin column locked", async () => {
    await open();
    expect(within(screen.getAllByRole("rowgroup")[0]!).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Được làm gì", "Quản trị (khoá)", "Soạn bài", "Biên tập từ"]);
    expect(box(`Quản trị: ${PERMISSION_LABEL["lesson.edit"]}`).disabled).toBe(true);
  });

  it("saves every changed role in one go, and nothing before that", async () => {
    await open();
    fireEvent.click(box(`Soạn bài: ${PERMISSION_LABEL["lesson.submit"]}`));
    fireEvent.click(box(`Biên tập từ: ${PERMISSION_LABEL["vocab.edit"]}`));
    expect(updateRole).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Lưu quyền" }));
    await waitFor(() => expect(updateRole).toHaveBeenCalledTimes(2));
    expect(updateRole).toHaveBeenCalledWith("e", "Soạn bài", ["lesson.edit", "lesson.submit"]);
    expect(updateRole).toHaveBeenCalledWith("v", "Biên tập từ", ["vocab.edit"]);
  });

  it("forgets the changes on Huỷ", async () => {
    await open();
    fireEvent.click(box(`Soạn bài: ${PERMISSION_LABEL["lesson.submit"]}`));
    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    expect(box(`Soạn bài: ${PERMISSION_LABEL["lesson.submit"]}`).checked).toBe(false);
    expect(screen.queryByRole("button", { name: "Lưu quyền" })).toBeNull();
  });

  it("shows why the server forbade a role change", async () => {
    updateRole.mockRejectedValue(Object.assign(new Error("403"), { reason: "Bạn không thể cấp hoặc sửa quyền mà mình không có" }));
    await open();
    fireEvent.click(box(`Soạn bài: ${PERMISSION_LABEL["lesson.submit"]}`));
    fireEvent.click(screen.getByRole("button", { name: "Lưu quyền" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Bạn không thể cấp hoặc sửa quyền mà mình không có");
  });
});
