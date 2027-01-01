// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WelcomeView } from "./welcome-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("../lib/session", () => ({ fetchSession: async () => null }));
vi.mock("./google-sign-in", () => ({ GoogleSignIn: () => null }));
vi.mock("./in-app-browser-notice", () => ({ InAppBrowserNotice: () => null }));

afterEach(cleanup);

describe("welcome view", () => {
  it("offers the admin sign-in from the sign-in card", () => {
    render(<WelcomeView />);
    fireEvent.click(screen.getByRole("button", { name: "Tôi đã có tài khoản" }));
    expect(screen.getByRole("link", { name: "Đăng nhập quản trị" }).getAttribute("href")).toBe("/admin/login");
  });
});
