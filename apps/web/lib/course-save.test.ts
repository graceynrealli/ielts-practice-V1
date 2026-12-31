import type { AdminCourseDeck, AdminCourseLesson, CourseLessonContent } from "@ielts/shared";
import { describe, expect, it, vi } from "vitest";
import { addLesson, createDeck, updateLesson } from "./course-save";

const content: CourseLessonContent = { title: "Mới", cards: [] };
const row = (order: number) => ({ id: `d-${order}`, order, title: "Bài", cardCount: 4, status: "draft" as const, rowVersion: 1 });
const deck: AdminCourseDeck = { id: "d", level: "A1", title: "Bộ A1", order: 2, lessons: [row(1), row(7)] };
const loaded: AdminCourseLesson = { ...row(7), deckId: "d", draft: content, published: null };
const api = (over: Partial<AdminCourseLesson> = {}) => ({
  courseDecks: vi.fn(async () => [deck]),
  courseLesson: vi.fn(async () => ({ ...loaded, ...over })),
  courseImport: vi.fn(async () => ({ deck: { id: "d", level: "A1" as const, title: "Bộ A1", order: 2 }, lessons: [] })),
});
const meta = { id: "d", level: "A1", title: "Bộ A1", order: 2 };

describe("saving by hand", () => {
  it("creates a deck with its first lesson", async () => {
    const calls = api();
    const next = { id: "moi", level: "A2" as const, title: "Mới", order: 1 };
    await expect(createDeck(calls, next, content)).resolves.toBe("moi-1");
    expect(calls.courseImport).toHaveBeenCalledWith({ deck: next, lessons: [{ order: 1, ...content }] }, false);
  });

  it("never writes a new deck over one that exists", async () => {
    const calls = api();
    await expect(createDeck(calls, { ...meta, level: "A1" }, content)).rejects.toThrow("Mã bộ này đã có");
    expect(calls.courseImport).not.toHaveBeenCalled();
  });

  it("puts a new lesson after the last one the server has now", async () => {
    const calls = api();
    await expect(addLesson(calls, "d", content)).resolves.toBe("d-8");
    expect(calls.courseImport).toHaveBeenCalledWith({ deck: meta, lessons: [{ order: 8, ...content }] }, false);
  });

  it("saves an opened lesson to the same place and reads it again", async () => {
    const calls = api();
    await updateLesson(calls, loaded, content);
    expect(calls.courseImport).toHaveBeenCalledWith({ deck: meta, lessons: [{ order: 7, ...content }] }, false);
    expect(calls.courseLesson).toHaveBeenCalledTimes(2);
  });

  it("does not write over a lesson that someone changed after it was opened", async () => {
    const calls = api({ rowVersion: 2 });
    await expect(updateLesson(calls, loaded, content)).rejects.toThrow("vừa được người khác sửa");
    expect(calls.courseImport).not.toHaveBeenCalled();
  });
});
