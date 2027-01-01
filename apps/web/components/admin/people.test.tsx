// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationFailed } from "../../lib/admin-api";
import { People } from "./people";

const users = vi.fn();
const roles = vi.fn();
const setUserRoles = vi.fn();
vi.mock("../../lib/admin-api", () => ({
  adminApi: { users: (q: unknown) => users(q), roles: () => roles(), setUserRoles: (id: string, r: string[]) => setUserRoles(id, r) },
  Conflict: class extends Error {},
  ValidationFailed: class extends Error {
    constructor(readonly errors: { path: string; message: string }[]) {
      super("x");
    }
  },
}));

const ROLES = [
  { id: "r-admin", key: "admin", name: "Quản trị", permissions: [] },
  { id: "r-editor", key: "editor", name: "Soạn bài", permissions: [] },
];
const page = (over: object = {}) => ({
  items: [{ id: "u1", name: "Linh", email: "linh@example.com", roleIds: ["r-editor"] }], total: 30, page: 1, pageSize: 25, ...over,
});

beforeEach(() => {
  window.history.replaceState(null, "", "/admin/people");
  users.mockReset().mockResolvedValue(page());
  roles.mockReset().mockResolvedValue(ROLES);
  setUserRoles.mockReset().mockResolvedValue(undefined);
});
afterEach(cleanup);

const open = async () => {
  render(<People />);
  await screen.findByRole("cell", { name: "linh@example.com" });
};

describe("People", () => {
  it("asks the server for the search, role and page in the address", async () => {
    window.history.replaceState(null, "", "/admin/people?q=li&role=r-editor&page=2");
    await open();
    expect(users).toHaveBeenLastCalledWith({ q: "li", roleId: "r-editor", page: 2 });
  });

  it("searches, filters and pages through the server", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Sau" }));
    await waitFor(() => expect(users).toHaveBeenLastCalledWith({ q: "", roleId: "", page: 2 }));
    fireEvent.change(screen.getByLabelText("Vai trò"), { target: { value: "r-admin" } });
    await waitFor(() => expect(users).toHaveBeenLastCalledWith({ q: "", roleId: "r-admin", page: 1 }));
    fireEvent.change(screen.getByLabelText("Tìm người dùng"), { target: { value: "minh" } });
    await waitFor(() => expect(users).toHaveBeenLastCalledWith({ q: "minh", roleId: "r-admin", page: 1 }));
  });

  it("changes roles only after Lưu", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Đổi vai trò của Linh" }));
    const panel = screen.getByRole("group", { name: "Vai trò của Linh" });
    fireEvent.click(within(panel).getByRole("checkbox", { name: "Quản trị" }));
    expect(setUserRoles).not.toHaveBeenCalled();
    fireEvent.click(within(panel).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(setUserRoles).toHaveBeenCalledWith("u1", ["r-editor", "r-admin"]));
    await waitFor(() => expect(screen.queryByRole("group", { name: "Vai trò của Linh" })).toBeNull());
  });

  it("goes to the last page when the one in the address is past the end", async () => {
    window.history.replaceState(null, "", "/admin/people?page=9");
    users.mockImplementation(async ({ page: asked }: { page: number }) => (asked > 2 ? page({ items: [], page: asked }) : page({ page: asked })));
    render(<People />);
    expect(await screen.findByRole("cell", { name: "linh@example.com" })).toBeTruthy();
    expect(users).toHaveBeenLastCalledWith({ q: "", roleId: "", page: 2 });
  });

  it("does not claim there is nobody while the cleared list is loading", async () => {
    window.history.replaceState(null, "", "/admin/people?q=zzz");
    users.mockImplementation(({ q }: { q: string }) => (q ? Promise.resolve(page({ items: [], total: 0 })) : new Promise(() => undefined)));
    render(<People />);
    fireEvent.click(await screen.findByRole("button", { name: "Xoá bộ lọc" }));
    expect(screen.queryByText("Chưa có người dùng nào.")).toBeNull();
    expect(screen.getByText("Đang tải…")).toBeTruthy();
  });

  it("closes the role panel when the list shows other people", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Đổi vai trò của Linh" }));
    fireEvent.click(screen.getByRole("button", { name: "Sau" }));
    expect(screen.queryByRole("group", { name: "Vai trò của Linh" })).toBeNull();
  });

  it("offers to clear the filters when nobody matches", async () => {
    window.history.replaceState(null, "", "/admin/people?q=zzz");
    users.mockImplementation(async ({ q }: { q: string }) => (q ? page({ items: [], total: 0 }) : page()));
    render(<People />);
    fireEvent.click(await screen.findByRole("button", { name: "Xoá bộ lọc" }));
    expect(await screen.findByRole("cell", { name: "linh@example.com" })).toBeTruthy();
  });

  it("shows the server's words when it refuses the roles", async () => {
    setUserRoles.mockRejectedValue(new ValidationFailed([{ path: "roleIds", message: "Bạn không thể gán quyền mà bạn không có" }]));
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Đổi vai trò của Linh" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Bạn không thể gán quyền mà bạn không có");
  });

  it("says which permission is missing when the role list is refused", async () => {
    roles.mockRejectedValue(new Error("403"));
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Đổi vai trò của Linh" }));
    const panel = screen.getByRole("group", { name: "Vai trò của Linh" });
    expect(within(panel).getByText(/cần thêm quyền “Vai trò & quyền”/)).toBeTruthy();
    expect(within(panel).queryByRole("link")).toBeNull();
  });

  it("shows why the server forbade the change", async () => {
    setUserRoles.mockRejectedValue(Object.assign(new Error("403"), { reason: "Chỉ Quản trị mới được giao vai trò Quản trị" }));
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Đổi vai trò của Linh" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Chỉ Quản trị mới được giao vai trò Quản trị");
  });
});
