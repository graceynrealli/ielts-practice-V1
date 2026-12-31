// @vitest-environment jsdom
import type { AdminCourseDeck, AdminCourseLesson } from "@ielts/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CourseLessonEditor, CourseNewDeck, CourseNewLesson } from "./course-editor";

const api = vi.hoisted(() => ({ courseDecks: vi.fn(), courseLesson: vi.fn(), courseImport: vi.fn() }));
const replace = vi.hoisted(() => vi.fn());
let canEdit = true;
let canRead = true;
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../../lib/admin-api", () => ({ adminApi: api, ValidationFailed: class extends Error {} }));
vi.mock("./admin-shell", () => ({ useCan: (permission: string) => (permission === "vocab.read" ? canRead : canEdit) }));

const row = { id: "d-1", order: 1, title: "Con vật", cardCount: 4, status: "draft" as const, rowVersion: 3, live: false };
const deck: AdminCourseDeck = { id: "d", level: "A1", title: "Bộ A1", order: 1, lessons: [row] };
const cards = ["cat", "dog", "hen", "pig"].map((word) => ({ word, pos: "noun" as const, ipa: "kæt", meaningVi: "mèo", examples: [{ en: `A ${word}.`, vi: "Một con." }] }));
const lesson: AdminCourseLesson = { ...row, deckId: "d", draft: { title: "Con vật", cards }, published: null };

const type = (label: string, value: string, index = 0) =>
  fireEvent.change(screen.getAllByLabelText(new RegExp(`^${label.replace(/[()]/g, "\\$&")}(Không|$)`))[index]!, { target: { value } });
const fillCards = () => {
  ["cat", "dog", "hen", "pig"].forEach((word, i) => {
    type("Từ", word, i);
    type("Phiên âm (IPA)", "kæt", i);
    type("Nghĩa", "mèo", i);
    type("Ví dụ 1 (tiếng Anh)", "A cat.", i);
    type("Ví dụ 1 (nghĩa)", "Con mèo.", i);
  });
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));

beforeEach(() => {
  canEdit = true;
  canRead = true;
  api.courseDecks.mockResolvedValue([deck]);
  api.courseLesson.mockResolvedValue(lesson);
  api.courseImport.mockResolvedValue({});
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("adding a lesson by hand", () => {
  it("saves what was typed as the next lesson and opens it", async () => {
    render(<CourseNewLesson deckId="d" />);
    type("Tên bài", "Đồ ăn");
    fillCards();
    save();
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/course/lessons/d-2"));
    expect(api.courseImport.mock.calls[0]![0].lessons[0]).toMatchObject({ order: 2, title: "Đồ ăn" });
  });

  it("shows each problem at its field and sends nothing", async () => {
    render(<CourseNewLesson deckId="d" />);
    save();
    expect((await screen.findAllByText("Không được để trống")).length).toBeGreaterThan(4);
    expect(screen.getByText(/ô chưa đúng/)).toBeTruthy();
    expect(api.courseImport).not.toHaveBeenCalled();
  });

  it("takes a message away as soon as its field is filled in", async () => {
    render(<CourseNewLesson deckId="d" />);
    save();
    await screen.findByText(/ô chưa đúng/);
    type("Tên bài", "Đồ ăn");
    fillCards();
    expect(screen.queryByText("Không được để trống")).toBeNull();
    expect(screen.queryByText(/ô chưa đúng/)).toBeNull();
    expect(api.courseImport).not.toHaveBeenCalled();
  });

  it("keeps what was typed when saving fails", async () => {
    api.courseImport.mockRejectedValue(new Error("offline"));
    render(<CourseNewLesson deckId="d" />);
    type("Tên bài", "Đồ ăn");
    fillCards();
    save();
    expect(await screen.findByText("Không lưu được. Kiểm tra mạng rồi thử lại.")).toBeTruthy();
    expect((screen.getByLabelText("Tên bài") as HTMLInputElement).value).toBe("Đồ ăn");
    expect(replace).not.toHaveBeenCalled();
  });

  it("adds and removes cards and examples within the limits", () => {
    render(<CourseNewLesson deckId="d" />);
    const removeCard = () => screen.getAllByRole("button", { name: "Xóa" }) as HTMLButtonElement[];
    expect(removeCard()[0]!.disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "+ Thêm thẻ" }));
    expect(screen.getAllByLabelText("Từ")).toHaveLength(5);
    fireEvent.click(removeCard()[4]!);
    expect(screen.getAllByLabelText("Từ")).toHaveLength(4);
    fireEvent.click(screen.getAllByRole("button", { name: "+ Thêm ví dụ" })[0]!);
    fireEvent.click(screen.getAllByRole("button", { name: "+ Thêm ví dụ" })[0]!);
    expect(screen.getByLabelText("Ví dụ 3 (tiếng Anh)")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "+ Thêm ví dụ" })).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Xóa ví dụ 3 của thẻ 1" }));
    expect(screen.queryByLabelText("Ví dụ 3 (tiếng Anh)")).toBeNull();
  });

  it("asks before a link throws away unsaved typing", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<CourseNewLesson deckId="d" />);
    const back = screen.getByRole("link", { name: "← Bộ thẻ từ" });
    expect(fireEvent.click(back)).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    type("Tên bài", "Đồ ăn");
    expect(fireEvent.click(back)).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
  });

  it("asks before the back button throws away unsaved typing", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const pushState = vi.spyOn(window.history, "pushState");
    render(<CourseNewLesson deckId="d" />);
    expect(pushState).not.toHaveBeenCalled();
    type("Tên bài", "Đồ ăn");
    type("Tên bài", "Đồ uống");
    expect(pushState).toHaveBeenCalledTimes(1);
    fireEvent.popState(window);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(back).not.toHaveBeenCalled();
    expect(pushState).toHaveBeenCalledTimes(2);
    confirm.mockReturnValue(true);
    fireEvent.popState(window);
    expect(back).toHaveBeenCalledTimes(1);
    // The step back that was just asked for must not be questioned again.
    fireEvent.popState(window);
    expect(confirm).toHaveBeenCalledTimes(2);
    for (const spy of [confirm, back, pushState]) spy.mockRestore();
  });

  it("asks before removing a card that has anything typed in it", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<CourseNewLesson deckId="d" />);
    fireEvent.click(screen.getByRole("button", { name: "+ Thêm thẻ" }));
    type("Nghĩa", "mèo", 4);
    fireEvent.click(screen.getAllByRole("button", { name: "Xóa" })[4]!);
    expect(confirm).toHaveBeenCalledWith("Xóa thẻ 5?");
    expect(screen.getAllByLabelText("Từ")).toHaveLength(5);
    confirm.mockRestore();
  });

  it("is closed to someone who may not read the course", () => {
    canRead = false;
    render(<CourseNewLesson deckId="d" />);
    expect(screen.getByText("Bạn chưa được cấp quyền vào mục này.")).toBeTruthy();
  });

  it("is closed to someone who may not edit", () => {
    canEdit = false;
    render(<CourseNewLesson deckId="d" />);
    expect(screen.getByText("Bạn chưa được cấp quyền vào mục này.")).toBeTruthy();
  });
});

describe("adding a deck by hand", () => {
  it("suggests the id from the title and creates the deck with its first lesson", async () => {
    render(<CourseNewDeck />);
    type("Tên bộ", "Đồ ăn");
    expect((screen.getByLabelText(/^Mã bộ/) as HTMLInputElement).value).toBe("cefr-a1-do-an");
    type("Tên bài", "Bài 1");
    fillCards();
    save();
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/course/lessons/cefr-a1-do-an-1"));
  });

  it("shows that the id is taken at the id field", async () => {
    render(<CourseNewDeck />);
    type("Tên bộ", "Đồ ăn");
    fireEvent.change(screen.getByLabelText(/^Mã bộ/), { target: { value: "d" } });
    type("Tên bài", "Bài 1");
    fillCards();
    save();
    expect(await screen.findByText("Mã bộ này đã có, hãy chọn mã khác.")).toBeTruthy();
    expect(api.courseImport).not.toHaveBeenCalled();
  });
});

describe("editing a lesson", () => {
  it("opens with the saved cards and hands back the lesson read after saving", async () => {
    const onDone = vi.fn();
    render(<CourseLessonEditor lesson={lesson} onDone={onDone} />);
    expect((screen.getAllByLabelText("Từ")[1] as HTMLInputElement).value).toBe("dog");
    type("Nghĩa", "con mèo");
    save();
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(lesson));
    expect(api.courseImport.mock.calls[0]![0].lessons[0].cards[0].meaningVi).toBe("con mèo");
  });

  it("goes back without saving when cancelled, asking first if something changed", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const onDone = vi.fn();
    render(<CourseLessonEditor lesson={lesson} onDone={onDone} />);
    type("Nghĩa", "con mèo");
    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    expect(onDone).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    expect(onDone).toHaveBeenCalledWith(null);
    confirm.mockRestore();
  });
});
