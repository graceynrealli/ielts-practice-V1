// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImportScreen } from "./import-screen";

const api = vi.hoisted(() => ({ program: vi.fn(), levelScales: vi.fn(), previewImport: vi.fn(), importLesson: vi.fn(), courseImport: vi.fn() }));
vi.mock("../../lib/admin-api", () => ({ adminApi: api, Conflict: class extends Error {}, ValidationFailed: class extends Error {} }));
vi.mock("./admin-shell", () => ({ useCan: () => true }));

beforeEach(() => {
  for (const mock of Object.values(api)) mock.mockReset();
  api.program.mockResolvedValue({ id: "ielts", name: "IELTS", levelScaleId: null, groups: [{ id: "ielts-reading", name: "Reading" }] });
  api.levelScales.mockResolvedValue([]);
  api.previewImport.mockResolvedValue({ status: "new", lessonId: "x", latestNumber: null, errors: [], warnings: [], changes: [] });
  api.courseImport.mockResolvedValue({ deck: { id: "d", level: null, title: "Reading", order: 1 }, lessons: [{ id: "d-1", title: "Bài thẻ 1", cardCount: 4, action: "create" }] });
});
afterEach(cleanup);

const choose = async (...contents: unknown[]) => {
  render(<ImportScreen programId="ielts" />);
  fireEvent.change(await screen.findByLabelText("Nhóm"), { target: { value: "ielts-reading" } });
  const files = contents.map((content, i) => {
    const text = JSON.stringify(content);
    return Object.assign(new File([text], `f${i}.json`), { text: async () => text });
  });
  fireEvent.change(screen.getByLabelText("File JSON"), { target: { files } });
};
const placement = { programId: "ielts", groupId: "ielts-reading", levelCode: null };
const deckFile = { deck: { id: "d", title: "x", order: 1 }, lessons: [] };

describe("ImportScreen", () => {
  it("previews a lesson file for the chosen group", async () => {
    await choose({ id: "x", title: "Bài x" });
    await screen.findByRole("button", { name: "Tạo 1 bản nháp" });
    expect(api.previewImport).toHaveBeenCalledWith({ id: "x", title: "Bài x" }, placement);
  });

  it("previews a deck file for the chosen group", async () => {
    await choose(deckFile);
    await screen.findByText("Bài thẻ 1");
    expect(api.courseImport).toHaveBeenCalledWith(deckFile, true, placement);
  });

  it("takes only one deck file for a group", async () => {
    await choose(deckFile, deckFile);
    expect((await screen.findByRole("alert")).textContent).toContain("một file bộ thẻ");
    expect(api.courseImport).not.toHaveBeenCalled();
  });
});
