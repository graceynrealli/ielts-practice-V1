// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Forbidden } from "../../lib/admin-api";
import { blankLesson } from "../../lib/lesson-draft";
import { EditorStep, LessonEditorProvider } from "./lesson-editor";

const api = vi.hoisted(() => ({
  versions: vi.fn(), save: vi.fn(), publish: vi.fn(), create: vi.fn(), placements: vi.fn(), savePlacements: vi.fn(), programs: vi.fn(), program: vi.fn(), levelScales: vi.fn(),
}));
vi.mock("../../lib/admin-api", () => ({ adminApi: api, Conflict: class extends Error {}, ValidationFailed: class extends Error {}, Forbidden: class extends Error {} }));
vi.mock("./admin-shell", () => ({ useCan: () => true }));
const path = vi.hoisted(() => ({ value: "" }));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => path.value, useRouter: () => router }));

const BASE = "/admin/courses/grammar/units/a1-04";
const item = { prompt: "p", options: ["a", "b"], answer: 0, explanation: "e" };
const lesson = {
  ...blankLesson(), id: "a1-04", slug: "a1-04", title: "Danh từ",
  sections: [{ type: "text", body: "b" }],
  exercises: [{ type: "choice", difficulty: "easy", title: "t", instruction: "i", items: [item] }],
};
const version = { lessonId: "a1-04", number: 1, status: "draft", rowVersion: 0, content: lesson, authorId: null, updatedAt: "" };
const group = (id: string, name: string) => ({ id, code: id, name, description: "", unitCount: 1 });
const programs = [
  { id: "grammar", name: "Ngữ pháp", levelScaleId: "cefr", groups: [group("g-a1", "A1")] },
  { id: "toeic", name: "TOEIC", levelScaleId: null, groups: [group("g-p1", "Part 1")] },
];

beforeEach(() => {
  path.value = `${BASE}/info`;
  for (const mock of [...Object.values(api), router.push, router.replace]) mock.mockReset();
  api.versions.mockResolvedValue([version]);
  api.placements.mockResolvedValue([{ programId: "grammar", groupId: "g-a1", levelCode: "A1", position: 4 }]);
  api.programs.mockResolvedValue(programs);
  api.program.mockImplementation(async (id: string) => programs.find((p) => p.id === id));
  api.levelScales.mockResolvedValue([{ id: "cefr", name: "CEFR", rowVersion: 1, levels: [{ code: "A1", name: "A1", unitCount: 1 }] }]);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const editor = (step: "info" | "theory") => (
  <LessonEditorProvider courseId="grammar" lessonId="a1-04">
    <EditorStep step={step} />
  </LessonEditorProvider>
);
const open = async () => {
  const view = render(editor("info"));
  await screen.findByRole("heading", { level: 1, name: "Danh từ" });
  return view;
};

describe("lesson editor", () => {
  it("AC9 shows why publishing was refused and keeps the lesson on screen", async () => {
    api.versions.mockResolvedValue([{ ...version, status: "in_review" }]);
    api.publish.mockRejectedValue(new Forbidden("Bạn đã viết bản này, cần người khác duyệt"));
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Xuất bản" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Bạn đã viết bản này, cần người khác duyệt");
    expect((screen.getByLabelText("Tên bài") as HTMLInputElement).value).toBe("Danh từ");
  });

  it("AC13 keeps unsaved edits while moving between the step addresses", async () => {
    const view = await open();
    fireEvent.change(screen.getByLabelText("Tên bài"), { target: { value: "Danh từ đếm được" } });
    path.value = `${BASE}/theory`;
    view.rerender(editor("theory"));
    path.value = `${BASE}/info`;
    view.rerender(editor("info"));

    expect((screen.getByLabelText("Tên bài") as HTMLInputElement).value).toBe("Danh từ đếm được");
    expect(api.versions).toHaveBeenCalledTimes(1);
  });

  it("asks before a link leaves the lesson with unsaved edits, not between its steps", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await open();
    fireEvent.change(screen.getByLabelText("Tên bài"), { target: { value: "Đã sửa" } });
    fireEvent.click(screen.getByRole("link", { name: "Lý thuyết" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(fireEvent.click(screen.getByRole("link", { name: "← Nội dung khoá" }))).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("AC15 names the problem in words and goes to its step", async () => {
    const view = await open();
    fireEvent.change(screen.getByLabelText("Tên bài"), { target: { value: "" } });
    path.value = `${BASE}/theory`;
    view.rerender(editor("theory"));
    fireEvent.click(screen.getByRole("button", { name: /^Tên bài: / }));
    expect(router.push).toHaveBeenCalledWith(`${BASE}/info`);
  });

  it("places a new lesson in a group of the course it was started from", async () => {
    path.value = "/admin/courses/toeic/units/new/info";
    api.create.mockResolvedValue({ ...version, lessonId: "a1-09" });
    render(
      <LessonEditorProvider courseId="toeic" lessonId={null}>
        <EditorStep step="info" />
      </LessonEditorProvider>,
    );
    await screen.findByRole("option", { name: "Part 1" });
    expect(screen.queryByRole("group", { name: "Lộ trình" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(api.create).toHaveBeenCalledWith(expect.anything(), { programId: "toeic", groupId: "g-p1", levelCode: null }));
  });

  it("AC14 does not edit level or order of a saved lesson, and places it in another course", async () => {
    api.savePlacements.mockResolvedValue([]);
    await open();
    expect(screen.queryByLabelText("Thứ tự trong trình độ")).toBeNull();
    const panel = await screen.findByRole("form", { name: "Chỗ xếp bài" });
    fireEvent.click(within(panel).getByRole("button", { name: "Thêm vào khoá khác" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Lưu chỗ xếp" }));
    await waitFor(() => expect(api.savePlacements).toHaveBeenCalledWith("lesson", "a1-04", [
      { programId: "grammar", groupId: "g-a1", levelCode: "A1" },
      { programId: "toeic", groupId: "g-p1", levelCode: null },
    ]));
  });
});
