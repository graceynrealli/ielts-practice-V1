// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VocabList } from "./vocab-list";

const vocab = vi.fn();
vi.mock("./admin-shell", () => ({ useCan: () => true }));
vi.mock("../../lib/admin-api", () => ({ adminApi: { vocab: (q: string) => vocab(q) } }));

const EMPTY = { items: [], total: 0, page: 1, pageSize: 50, publishedByLevel: { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0 } };
const asked = () => vocab.mock.calls.at(-1)?.[0] as string;

beforeEach(() => {
  window.history.replaceState(null, "", "/admin/vocab");
  vocab.mockReset().mockResolvedValue(EMPTY);
});
afterEach(cleanup);

describe("VocabList filters", () => {
  it("starts from the address, so back and reload keep them", async () => {
    window.history.replaceState(null, "", "/admin/vocab?q=cat&level=A2&unreviewed=true");
    render(<VocabList />);
    await waitFor(() => expect(asked()).toBe("?q=cat&level=A2&unreviewed=true&page=1"));
    expect((screen.getByLabelText("Tìm từ") as HTMLInputElement).value).toBe("cat");
  });

  it("writes the filters to the address and clears them all", async () => {
    render(<VocabList />);
    await waitFor(() => expect(vocab).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText("Cấp"), { target: { value: "B1" } });
    fireEvent.change(screen.getByLabelText("Tìm từ"), { target: { value: "dog" } });
    await waitFor(() => expect(window.location.search).toBe("?level=B1&q=dog"));
    fireEvent.click(await screen.findByRole("button", { name: "Xoá bộ lọc" }));
    await waitFor(() => expect(asked()).toBe("?page=1"));
    expect(window.location.search).toBe("");
    expect((screen.getByLabelText("Tìm từ") as HTMLInputElement).value).toBe("");
    expect(await screen.findByText("Không có từ nào.")).toBeTruthy();
  });
});
