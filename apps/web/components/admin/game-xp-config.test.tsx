// @vitest-environment jsdom
import { DEFAULT_GAME_XP_CONFIG, type GameXpConfigAdmin } from "@ielts/shared";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GameXpConfig } from "./game-xp-config";

const can = vi.fn();
vi.mock("./admin-shell", () => ({ useCan: (p: string) => can(p) }));

const fetchMock = vi.fn();

const stored: GameXpConfigAdmin = { config: DEFAULT_GAME_XP_CONFIG, rowVersion: 0, updatedBy: null, updatedAt: null };
const reply = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));
const sentBody = (call: number) => JSON.parse((fetchMock.mock.calls[call]?.[1] as { body: string }).body) as unknown;

beforeEach(() => {
  can.mockReset().mockReturnValue(true);
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const open = async () => {
  render(<GameXpConfig />);
  return (await screen.findByLabelText("Trần XP game mỗi ngày")) as HTMLInputElement;
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu XP trò chơi" }));
const game = (name: string) => within(screen.getByRole("group", { name }));

describe("GameXpConfig", () => {
  it("renders nothing and asks for nothing without xp.manage", () => {
    can.mockReturnValue(false);
    const { container } = render(<GameXpConfig />);
    expect(container.innerHTML).toBe("");
    expect(can).toHaveBeenCalledWith("xp.manage");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lists what will change before anything is saved", async () => {
    fetchMock.mockReturnValue(reply(200, stored));
    const cap = await open();
    fireEvent.change(cap, { target: { value: "30" } });
    expect(within(screen.getByRole("list", { name: "Thay đổi sẽ lưu" })).getByText("Trần XP mỗi ngày: 20 → 30")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows a skeleton while loading", () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    render(<GameXpConfig />);
    expect(screen.getByLabelText("Đang tải XP trò chơi")).toBeTruthy();
  });

  it("offers 'Thử lại' when loading fails", async () => {
    fetchMock.mockReturnValueOnce(reply(500, {})).mockReturnValueOnce(reply(200, stored));
    render(<GameXpConfig />);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByLabelText("Trần XP game mỗi ngày")).toBeTruthy();
  });

  it("shows the defaults when nothing was saved, with 'Theo level' only for solo Lật thẻ and Tìm từ", async () => {
    fetchMock.mockReturnValue(reply(200, stored));
    const cap = await open();
    expect(cap.value).toBe("20");
    expect(screen.getByText(/Chưa lưu lần nào/)).toBeTruthy();
    expect(screen.getAllByRole("option", { name: "Theo level" })).toHaveLength(2);
    for (const name of ["Lật thẻ", "Tìm từ"]) {
      const solo = within(game(name).getByRole("group", { name: "Chơi một mình" }));
      expect(solo.getByRole("option", { name: "Theo level" })).toBeTruthy();
    }
  });

  it("saves the whole config, including a per-level rule", async () => {
    fetchMock.mockReturnValueOnce(reply(200, stored)).mockImplementationOnce((_url, init: { body: string }) => {
      const sent = JSON.parse(init.body) as { config: unknown };
      return reply(200, { config: sent.config, rowVersion: 1, updatedBy: "u1", updatedAt: "2026-12-31T00:00:00.000Z" });
    });
    await open();
    const solo = within(game("Lật thẻ").getByRole("group", { name: "Chơi một mình" }));
    fireEvent.change(solo.getByLabelText("Cách tính"), { target: { value: "per_level" } });
    for (let n = 1; n <= 5; n += 1) fireEvent.change(solo.getByLabelText(new RegExp(`^Bàn ${n} `)), { target: { value: String(n) } });
    save();
    expect(await screen.findByText("Đã lưu")).toBeTruthy();
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/admin/game-xp-config");
    expect(sentBody(1)).toEqual({
      rowVersion: 0,
      config: {
        ...DEFAULT_GAME_XP_CONFIG,
        games: { ...DEFAULT_GAME_XP_CONFIG.games, memory: { ...DEFAULT_GAME_XP_CONFIG.games.memory, solo: { mode: "per_level", boards: [1, 2, 3, 4, 5] } } },
      },
    });
  });

  it("puts the error beside the wrong field and sends nothing", async () => {
    fetchMock.mockReturnValue(reply(200, stored));
    const cap = await open();
    fireEvent.change(cap, { target: { value: "1001" } });
    save();
    expect(cap.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Nhập số nguyên từ 0 đến 1000")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("clears only the error of the field being edited", async () => {
    fetchMock.mockReturnValue(reply(200, stored));
    const cap = await open();
    const bonus = screen.getByLabelText("Thưởng ván đầu ngày (XP)");
    fireEvent.change(cap, { target: { value: "x" } });
    fireEvent.change(bonus, { target: { value: "y" } });
    save();
    fireEvent.change(cap, { target: { value: "30" } });
    expect(cap.getAttribute("aria-invalid")).toBeNull();
    expect(bonus.getAttribute("aria-invalid")).toBe("true");
  });

  it("shows the API's field error beside its field", async () => {
    fetchMock.mockReturnValueOnce(reply(200, stored)).mockReturnValueOnce(reply(400, { errors: [{ path: "config.dailyCap", message: "x" }] }));
    const cap = await open();
    fireEvent.change(cap, { target: { value: "30" } });
    save();
    await waitFor(() => expect(cap.getAttribute("aria-invalid")).toBe("true"));
    expect(cap.value).toBe("30");
  });

  it("keeps what was typed when saving fails", async () => {
    fetchMock.mockReturnValueOnce(reply(200, stored)).mockImplementationOnce(() => Promise.reject(new TypeError("offline")));
    const cap = await open();
    fireEvent.change(cap, { target: { value: "30" } });
    save();
    expect(await screen.findByText(/Không lưu được/)).toBeTruthy();
    expect(cap.value).toBe("30");
  });

  it("on 409 shows what the other person changed, then saves over the newer version only when asked", async () => {
    const newer = { config: { ...DEFAULT_GAME_XP_CONFIG, dailyCap: 50 }, rowVersion: 2, updatedBy: "u2", updatedAt: "2026-12-31T00:00:00.000Z" };
    fetchMock.mockReturnValueOnce(reply(200, stored)).mockReturnValueOnce(reply(409, newer)).mockReturnValueOnce(reply(200, { ...newer, rowVersion: 3 }));
    const cap = await open();
    fireEvent.change(cap, { target: { value: "30" } });
    save();
    expect(await screen.findByText("Trần XP mỗi ngày: 20 → 50")).toBeTruthy();
    expect(cap.value).toBe("30");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Giữ giá trị của tôi" }));
    save();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(sentBody(2)).toMatchObject({ rowVersion: 2, config: { dailyCap: 30 } });
  });

  it("on 409 can take the newer values instead", async () => {
    const newer = { ...stored, config: { ...DEFAULT_GAME_XP_CONFIG, dailyCap: 50 }, rowVersion: 2 };
    fetchMock.mockReturnValueOnce(reply(200, stored)).mockReturnValueOnce(reply(409, newer));
    const cap = await open();
    fireEvent.change(cap, { target: { value: "30" } });
    save();
    fireEvent.click(await screen.findByRole("button", { name: /Tải giá trị mới/ }));
    expect(cap.value).toBe("50");
  });

  it("still says the save is unknown after reloading, when the answer to it cannot be read", async () => {
    fetchMock.mockReturnValueOnce(reply(200, stored)).mockReturnValueOnce(reply(200, { nonsense: true })).mockReturnValueOnce(reply(200, stored));
    const cap = await open();
    fireEvent.change(cap, { target: { value: "30" } });
    save();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(await screen.findByText(/chưa rõ đã lưu hay chưa/)).toBeTruthy();
    expect((screen.getByLabelText("Trần XP game mỗi ngày") as HTMLInputElement).value).toBe("20");
  });
});
