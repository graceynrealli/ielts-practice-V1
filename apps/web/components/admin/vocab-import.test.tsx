// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Topics } from "./topics";
import { VocabImport } from "./vocab-import";

const api = vi.hoisted(() => ({ topics: vi.fn(), programs: vi.fn(), importVocab: vi.fn(), saveTopics: vi.fn() }));
vi.mock("../../lib/admin-api", () => ({ adminApi: api, Conflict: class extends Error {}, ValidationFailed: class extends Error {} }));
vi.mock("./admin-shell", () => ({ useCan: () => true }));

afterEach(cleanup);
api.programs.mockResolvedValue([{ id: "ielts", name: "IELTS" }]);
api.topics.mockResolvedValue({ rowVersion: 3, topics: [{ key: "family", name: "Gia đình", wordCount: 2 }, { key: "food", name: "Đồ ăn", wordCount: 0 }] });
api.saveTopics.mockResolvedValue({ rowVersion: 4, topics: [] });

describe("VocabImport", () => {
  it("previews the file, then creates the new words", async () => {
    api.importVocab.mockResolvedValue({ rows: [{ index: 0, word: "cat", action: "create", errors: [] }], created: 1 });
    render(<VocabImport />);
    const text = "word,meaningVi\ncat,mèo";
    fireEvent.change(screen.getByLabelText("File CSV"), { target: { files: [Object.assign(new File([text], "a.csv"), { text: async () => text })] } });
    fireEvent.click(await screen.findByRole("button", { name: "Tạo 1 từ nháp" }));
    await screen.findByText(/Đã tạo 1 từ nháp/);
    expect(api.importVocab.mock.calls.map((call) => call[2])).toEqual([true, false]);
  });
});

describe("Topics", () => {
  it("adds a topic and saves the whole list; a topic with words cannot be removed", async () => {
    window.history.replaceState(null, "", "/admin/config/topics");
    render(<Topics />);
    expect((await screen.findByRole<HTMLButtonElement>("button", { name: "Bỏ family" })).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Mã (chữ a-z)"), { target: { value: "sports" } });
    fireEvent.change(screen.getByLabelText("Tên chủ đề mới"), { target: { value: "Thể thao" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm vào danh sách" }));
    fireEvent.click(screen.getByRole("button", { name: "Bỏ food" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu danh sách chủ đề" }));
    expect(api.saveTopics).toHaveBeenCalledWith({ rowVersion: 3, topics: [{ key: "sports", name: "Thể thao" }, { key: "family", name: "Gia đình" }] });
  });
});
