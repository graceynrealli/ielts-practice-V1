// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LogoutControl } from "../components/logout-control";

const flush = vi.fn();
const clearAndLogout = vi.fn();

vi.mock("./session", () => ({ logout: vi.fn(), sendSyncJob: vi.fn() }));
vi.mock("./logout-flow", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./logout-flow")>()),
  flushBeforeLogout: (...a: unknown[]) => flush(...a),
  logoutAndClear: (...a: unknown[]) => clearAndLogout(...a),
}));

const assign = vi.fn();

beforeEach(() => {
  flush.mockReset();
  clearAndLogout.mockReset();
  assign.mockReset();
  Object.defineProperty(window, "location", { configurable: true, value: { assign } });
});
afterEach(cleanup);

describe("log out flow (useLogout through LogoutControl)", () => {
  it("logs out straight away when nothing is left unsent", async () => {
    flush.mockResolvedValue(0);
    clearAndLogout.mockResolvedValue(true);
    render(<LogoutControl />);
    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("/welcome"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks first when results are unsent, and stays signed in on 'Ở lại'", async () => {
    flush.mockResolvedValue(2);
    render(<LogoutControl />);
    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
    expect(await screen.findByRole("alertdialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ở lại" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(clearAndLogout).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it("logs out after 'Vẫn đăng xuất'", async () => {
    flush.mockResolvedValue(1);
    clearAndLogout.mockResolvedValue(true);
    render(<LogoutControl />);
    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
    fireEvent.click(await screen.findByRole("button", { name: "Vẫn đăng xuất" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("/welcome"));
  });

  it("shows an error and does not leave the page when the server refuses", async () => {
    flush.mockResolvedValue(0);
    clearAndLogout.mockResolvedValue(false);
    render(<LogoutControl />);
    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(assign).not.toHaveBeenCalled();
  });
});
