// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthMenu } from "./auth-menu";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
vi.mock("../lib/session", () => ({ fetchSession: async () => ({ id: "u1", email: "a@example.com", name: "An" }) }));
vi.mock("../lib/account-sync", () => ({ syncAccount: async () => ({ status: "merged", lessons: 2, skipped: 0, xp: null }) }));
vi.mock("./logout-control", () => ({ LogoutControl: () => null }));

describe("AuthMenu merge notice", () => {
  let root: Root;
  let host: HTMLElement;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    path = "/";
    host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });

  // The header stays mounted across pages now, so the notice has to be dropped on navigation.
  it("goes away when the learner moves to another page", async () => {
    await act(async () => root.render(<AuthMenu />));
    expect(host.querySelector('[role="status"]')).not.toBeNull();
    path = "/roadmap";
    await act(async () => root.render(<AuthMenu />));
    expect(host.querySelector('[role="status"]')).toBeNull();
  });
});
