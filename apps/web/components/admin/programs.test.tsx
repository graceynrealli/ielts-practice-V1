// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LevelScales } from "./level-scales";
import { ProgramContent } from "./program-content";
import { ProgramList } from "./program-list";
import { ProgramSettings } from "./program-settings";

const api = vi.hoisted(() => ({
  programs: vi.fn(), program: vi.fn(), createProgram: vi.fn(), updateProgram: vi.fn(), deleteProgram: vi.fn(), saveGroups: vi.fn(),
  units: vi.fn(), orderUnits: vi.fn(), levelScales: vi.fn(), createLevelScale: vi.fn(), updateLevelScale: vi.fn(),
}));
vi.mock("../../lib/admin-api", () => ({
  adminApi: api,
  Conflict: class extends Error {},
  ValidationFailed: class extends Error {
    constructor(readonly errors: { path: string; message: string }[]) { super("invalid"); }
  },
}));
vi.mock("./admin-shell", () => ({ useCan: () => true }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const program = (over: object = {}) => ({
  id: "toeic", name: "TOEIC", description: "", levelScaleId: null, sortOrder: 4, status: "draft", system: false, rowVersion: 1, unitCount: 2, ...over,
});
const detail = () => ({ ...program(), groups: [{ id: "g1", code: "part-1", name: "Part 1", description: "", unitCount: 2 }] });
const unit = (id: string, position: number, over: object = {}) => ({
  type: "lesson", id, title: `Bài ${id}`, groupId: "g1", levelCode: null, position, status: "published", rowVersion: null, ...over,
});

beforeEach(() => {
  window.history.replaceState(null, "", "/admin/courses");
  for (const mock of Object.values(api)) mock.mockReset();
  api.programs.mockResolvedValue([program(), program({ id: "cefr", name: "Từ vựng CEFR", status: "open", system: true })]);
  api.program.mockResolvedValue(detail());
  api.units.mockResolvedValue([unit("a", 1), unit("b", 2, { status: "draft" })]);
  api.levelScales.mockResolvedValue([{ id: "cefr", name: "CEFR", rowVersion: 1, levels: [{ code: "A1", name: "A1", unitCount: 3 }] }]);
  api.createProgram.mockResolvedValue(detail());
  api.saveGroups.mockResolvedValue(detail());
  api.orderUnits.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe("program list", () => {
  it("searches and filters, and offers to clear", async () => {
    render(<ProgramList />);
    await screen.findByRole("link", { name: "TOEIC" });
    fireEvent.change(screen.getByLabelText("Trạng thái"), { target: { value: "open" } });
    expect(screen.queryByRole("link", { name: "TOEIC" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Tìm khoá học"), { target: { value: "zzz" } });
    fireEvent.click(screen.getByRole("button", { name: "Xoá bộ lọc" }));
    expect(screen.getByRole("link", { name: "TOEIC" })).toBeTruthy();
  });

  it("AC8 checks the code before sending and creates the program", async () => {
    render(<ProgramList />);
    await screen.findByRole("link", { name: "TOEIC" });
    fireEvent.click(screen.getByRole("button", { name: "Tạo khoá" }));
    const form = screen.getByRole("form", { name: "Khoá mới" });
    fireEvent.change(within(form).getByLabelText(/^Mã khoá/), { target: { value: "Có dấu" } });
    fireEvent.click(within(form).getByRole("button", { name: "Tạo khoá" }));
    expect(api.createProgram).not.toHaveBeenCalled();
    expect(within(form).getAllByRole("alert")).toHaveLength(2);

    fireEvent.change(within(form).getByLabelText(/^Mã khoá/), { target: { value: "gmat" } });
    fireEvent.change(within(form).getByLabelText(/^Tên khoá/), { target: { value: "GMAT" } });
    fireEvent.click(within(form).getByRole("button", { name: "Tạo khoá" }));
    await waitFor(() => expect(api.createProgram).toHaveBeenCalledWith({ id: "gmat", name: "GMAT", description: "", levelScaleId: null, status: "draft" }));
  });
});

describe("program settings", () => {
  it("AC9 adds the missing groups of a template and saves them in order", async () => {
    render(<ProgramSettings programId="toeic" />);
    const form = await screen.findByRole("form", { name: "Nhóm trong khoá" });
    fireEvent.change(within(form).getByLabelText("Lấy nhóm từ mẫu"), { target: { value: "toeic" } });
    fireEvent.click(within(form).getByRole("button", { name: "Lưu nhóm" }));
    await waitFor(() => expect(api.saveGroups).toHaveBeenCalled());
    const [id, rowVersion, groups] = api.saveGroups.mock.calls[0] as [string, number, { id?: string; code: string }[]];
    expect([id, rowVersion]).toEqual(["toeic", 1]);
    expect(groups.map((g) => g.code)).toEqual(["part-1", "part-2", "part-3", "part-4", "part-5", "part-6", "part-7"]);
    expect(groups[0]?.id).toBe("g1");
  });

  it("does not offer to remove a group that has lessons", async () => {
    render(<ProgramSettings programId="toeic" />);
    expect((await screen.findByRole("button", { name: "Bỏ Part 1" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("program content", () => {
  it("AC12 moves a lesson within its group", async () => {
    render(<ProgramContent programId="toeic" />);
    fireEvent.click(await screen.findByRole("button", { name: "Đưa Bài b lên" }));
    await waitFor(() => expect(api.orderUnits).toHaveBeenCalledWith("toeic", "g1", [{ type: "lesson", id: "b" }, { type: "lesson", id: "a" }]));
  });

  it("AC12 filters by status and hides ordering while filtered", async () => {
    render(<ProgramContent programId="toeic" />);
    await screen.findByRole("link", { name: "Bài a" });
    fireEvent.change(screen.getByLabelText("Trạng thái"), { target: { value: "draft" } });
    expect(screen.queryByRole("link", { name: "Bài a" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Đưa Bài b lên" })).toBeNull();
  });
});

describe("level scales", () => {
  it("AC10 adds a level and keeps one in use", async () => {
    api.updateLevelScale.mockResolvedValue({});
    render(<LevelScales />);
    const form = await screen.findByRole("form", { name: "Thang CEFR" });
    expect((within(form).getByRole("button", { name: "Bỏ mức A1" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(form).getByRole("button", { name: "Thêm mức" }));
    fireEvent.change(within(form).getByLabelText("Mã mức 2"), { target: { value: "A2" } });
    fireEvent.click(within(form).getByRole("button", { name: "Lưu thang" }));
    await waitFor(() => expect(api.updateLevelScale).toHaveBeenCalledWith("cefr", { rowVersion: 1, name: "CEFR", levels: [{ code: "A1", name: "A1" }, { code: "A2", name: "A2" }] }));
  });
});
