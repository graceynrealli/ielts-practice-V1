// @vitest-environment jsdom
import type { Permission, UnitType } from "@ielts/shared";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlacementsPanel } from "./placements-panel";

let granted: Permission[] = [];
vi.mock("./admin-shell", () => ({ useCan: (p: Permission) => granted.includes(p) }));
vi.mock("../../lib/admin-api", () => ({
  adminApi: {
    placements: async () => [],
    programs: async () => [{ id: "grammar" }],
    levelScales: async () => [],
    program: async () => ({ id: "grammar", name: "Ngữ pháp", levelScaleId: null, groups: [{ id: "g1", name: "Nhóm 1" }] }),
  },
  Conflict: class extends Error {},
  ValidationFailed: class extends Error {},
}));

beforeEach(() => {
  granted = [];
});
afterEach(cleanup);

describe("PlacementsPanel rights", () => {
  it.each<[UnitType, Permission]>([
    ["lesson", "lesson.edit"],
    ["lesson", "lesson.publish"],
    ["cards", "vocab.edit"],
    ["cards", "vocab.publish"],
  ])("offers saving a %s to someone with %s", async (type, permission) => {
    granted = [permission];
    render(<PlacementsPanel type={type} unitId="u1" />);
    expect(await screen.findByRole("button", { name: /Lưu/ })).toBeTruthy();
  });

  it.each<[UnitType, Permission]>([
    ["lesson", "lesson.read_draft"],
    ["cards", "vocab.read"],
    ["cards", "lesson.edit"],
  ])("only shows the placements of a %s to someone with %s", async (type, permission) => {
    granted = [permission];
    render(<PlacementsPanel type={type} unitId="u1" />);
    expect(await screen.findByRole("heading", { name: "Bài nằm trong khoá nào" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText(/chưa có quyền đổi/)).toBeTruthy();
  });
});
