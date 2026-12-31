// @vitest-environment jsdom
import { MEMORY_STYLES, MEMORY_STYLE_INFO, type MemoryStyle } from "@ielts/shared";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GameConfig } from "./game-config";

const memoryConfig = vi.fn();
const saveMemoryConfig = vi.fn();
vi.mock("./admin-shell", () => ({ useCan: () => true }));
vi.mock("../../lib/admin-api", () => ({ adminApi: { memoryConfig: () => memoryConfig(), saveMemoryConfig: (s: string) => saveMemoryConfig(s) } }));

const current: MemoryStyle = MEMORY_STYLES[0]!;
const other: MemoryStyle = MEMORY_STYLES[1]!;
const radio = (style: MemoryStyle) => screen.getByRole("radio", { name: new RegExp(MEMORY_STYLE_INFO[style].label) }) as HTMLInputElement;
const apply = () => screen.getByRole("button", { name: "Áp dụng" }) as HTMLButtonElement;

beforeEach(() => {
  memoryConfig.mockReset().mockResolvedValue({ style: current });
  saveMemoryConfig.mockReset().mockImplementation(async (style) => ({ style }));
});
afterEach(cleanup);

describe("GameConfig", () => {
  it("changes the card style only after Áp dụng", async () => {
    render(<GameConfig />);
    await screen.findByRole("button", { name: "Áp dụng" });
    expect(apply().disabled).toBe(true);
    fireEvent.click(radio(other));
    expect(radio(other).checked).toBe(true);
    expect(saveMemoryConfig).not.toHaveBeenCalled();
    fireEvent.click(apply());
    await waitFor(() => expect(saveMemoryConfig).toHaveBeenCalledWith(other));
    expect(await screen.findByText("Đã lưu. Ván mới sẽ dùng kiểu này.")).toBeTruthy();
    expect(apply().disabled).toBe(true);
  });

  it("keeps the choice and says so when saving fails", async () => {
    saveMemoryConfig.mockRejectedValue(new Error("offline"));
    render(<GameConfig />);
    await screen.findByRole("button", { name: "Áp dụng" });
    fireEvent.click(radio(other));
    fireEvent.click(apply());
    expect(await screen.findByText(/Không lưu được/)).toBeTruthy();
    expect(radio(other).checked).toBe(true);
  });
});
