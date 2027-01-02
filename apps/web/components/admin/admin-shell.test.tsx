// @vitest-environment jsdom
import type { Permission } from "@ielts/shared";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminShell } from "./admin-shell";

const permissions = vi.fn<() => Promise<Permission[]>>();
const path = vi.fn<() => string>();
vi.mock("next/navigation", () => ({ usePathname: () => path() }));
vi.mock("../../lib/admin-api", () => ({ adminApi: { permissions: () => permissions() } }));
vi.mock("../../lib/session", () => ({ fetchSession: async () => ({ name: "Grace", email: "g@example.com" }) }));
vi.mock("../logout-control", () => ({ LogoutControl: () => <button type="button">Đăng xuất</button> }));

beforeEach(() => {
  permissions.mockReset();
  path.mockReset().mockReturnValue("/admin/courses");
});
afterEach(cleanup);

const open = async (granted: Permission[]) => {
  permissions.mockResolvedValue(granted);
  render(<AdminShell>nội dung</AdminShell>);
  return await screen.findByRole("navigation", { name: "Quản trị" });
};
const links = (name: string) => within(screen.getByRole("group", { name })).getAllByRole("link").map((a) => a.textContent);
const current = (nav: HTMLElement) => within(nav).queryAllByRole("link", { current: "page" }).map((a) => a.textContent);

describe("AdminShell", () => {
  it("groups the menu into content, games and system", async () => {
    await open(["lesson.read_draft", "vocab.read", "xp.manage", "game.manage", "user.manage", "role.manage", "audit.read"]);
    expect(links("Nội dung")).toEqual(["Khoá học", "Tất cả bài học", "Bộ thẻ từ", "Kho từ cho game"]);
    expect(links("Game & thưởng")).toEqual(["Điểm XP", "Kiểu thẻ game"]);
    expect(links("Hệ thống")).toEqual(["Người dùng", "Vai trò & quyền", "Nhật ký"]);
  });

  it("shows the overview first, only with stats.read, and marks it current only on /admin", async () => {
    path.mockReturnValue("/admin");
    const nav = await open(["stats.read", "audit.read"]);
    expect(links("Tổng quan")).toEqual(["Tổng quan"]);
    expect(current(nav)).toEqual(["Tổng quan"]);
    cleanup();
    path.mockReturnValue("/admin/audit");
    const other = await open(["stats.read", "audit.read"]);
    expect(current(other)).toEqual(["Nhật ký"]);
  });

  it("hides items without permission and groups that end up empty", async () => {
    await open(["audit.read"]);
    expect(links("Hệ thống")).toEqual(["Nhật ký"]);
    expect(screen.queryByRole("group", { name: "Nội dung" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Game & thưởng" })).toBeNull();
  });

  it("offers the word topics only to someone who may open that page (read and manage)", async () => {
    await open(["program.manage"]);
    expect(links("Nội dung")).toEqual(["Thang trình độ"]);
    cleanup();
    await open(["program.manage", "vocab.read"]);
    expect(links("Nội dung")).toContain("Chủ đề từ");
  });

  it("links the card decks menu to the deck list, not to the redirecting old address", async () => {
    await open(["vocab.read"]);
    expect(screen.getByRole("link", { name: "Bộ thẻ từ" }).getAttribute("href")).toBe("/admin/course/decks");
  });

  it.each([
    ["/admin/courses", "Khoá học"],
    ["/admin/lessons/abc", "Tất cả bài học"],
    ["/admin/course/import", "Bộ thẻ từ"],
    ["/admin/courses/grammar/settings", "Khoá học"],
    ["/admin/vocab/new", "Kho từ cho game"],
    ["/admin/xp", "Điểm XP"],
  ])("marks exactly one item for %s", async (address, label) => {
    path.mockReturnValue(address);
    const nav = await open(["lesson.read_draft", "vocab.read", "xp.manage"]);
    expect(current(nav)).toEqual([label]);
  });

  it("shows who is signed in and a way back to the learner site", async () => {
    await open(["audit.read"]);
    expect(await screen.findByText("Grace")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Về trang học" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("button", { name: "Đăng xuất" })).toBeTruthy();
  });
});
