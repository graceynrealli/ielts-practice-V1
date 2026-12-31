// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminLink } from "./admin-link";

let path = "/";
const permissions = vi.fn<() => Promise<string[]>>();
vi.mock("next/navigation", () => ({ usePathname: () => path }));
vi.mock("../../lib/admin-api", () => ({ adminApi: { permissions: () => permissions() } }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/** Shows the link on "/", then moves to another page with the header still mounted. */
const visitTwoPages = async () => {
  path = "/";
  const view = render(<AdminLink />);
  await vi.waitFor(() => expect(permissions).toHaveBeenCalledTimes(1));
  path = "/roadmap";
  view.rerender(<AdminLink />);
};

describe("AdminLink across pages", () => {
  it("asks again on the next page when the first answer failed", async () => {
    permissions.mockRejectedValueOnce(new Error("down")).mockResolvedValue(["lesson:edit"]);
    await visitTwoPages();
    expect(await screen.findByRole("link", { name: "Quản trị" })).toBeTruthy();
  });

  it("does not ask again once answered, admin or not", async () => {
    permissions.mockResolvedValue([]);
    await visitTwoPages();
    expect(permissions).toHaveBeenCalledTimes(1);
  });
});
