// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { XpConfig } from "./xp-config";

vi.mock("./admin-shell", () => ({ useCan: () => true }));
const fetchMock = vi.fn();
const stored = { easy: 5, medium: 10, hard: 20, rowVersion: 1, updatedAt: "2026-12-31T00:00:00.000Z", updatedBy: null };

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(stored), { status: 200 })));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("XpConfig summary", () => {
  it("shows the values in use and says what will change before saving", async () => {
    render(<XpConfig />);
    const medium = await screen.findByLabelText("Vừa");
    expect(screen.getByText("Đang dùng: Dễ 5 · Vừa 10 · Khó 20")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Thay đổi sẽ lưu" })).toBeNull();
    fireEvent.change(medium, { target: { value: "15" } });
    expect(within(screen.getByRole("list", { name: "Thay đổi sẽ lưu" })).getByText("Vừa: 10 → 15")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
